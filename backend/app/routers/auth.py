from fastapi import APIRouter, HTTPException, Depends, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import Optional
import uuid
import secrets
import hashlib
from datetime import datetime, timedelta

from ..database import get_db
from ..models import User, UserCreate, UserResponse, ApiKeyResponse

router = APIRouter()
security = HTTPBearer(auto_error=False)

class AuthService:
    @staticmethod
    def generate_api_key() -> str:
        """Generate a secure API key"""
        return secrets.token_urlsafe(32)
    
    @staticmethod
    def hash_api_key(api_key: str) -> str:
        """Hash API key for storage"""
        return hashlib.sha256(api_key.encode()).hexdigest()
    
    @staticmethod
    def verify_api_key(api_key: str, hashed_key: str) -> bool:
        """Verify API key against hash"""
        return hashlib.sha256(api_key.encode()).hexdigest() == hashed_key

auth_service = AuthService()

async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    x_api_key: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """Get current user from API key"""
    
    api_key = None
    
    # Try to get API key from Authorization header
    if credentials:
        api_key = credentials.credentials
    
    # Try to get API key from X-API-Key header
    if not api_key and x_api_key:
        api_key = x_api_key
    
    if not api_key:
        return None
    
    # Find user by API key
    user = db.query(User).filter(User.api_key == api_key).first()
    
    if not user or not user.is_active:
        return None
    
    return user

async def require_auth(current_user: User = Depends(get_current_user)) -> User:
    """Require authentication for protected endpoints"""
    if not current_user:
        raise HTTPException(
            status_code=401,
            detail="Authentication required. Please provide a valid API key."
        )
    return current_user

@router.post("/register", response_model=UserResponse)
async def register_user(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user and generate API key"""
    
    # Check if user already exists
    existing_user = None
    
    if user_data.email:
        existing_user = db.query(User).filter(User.email == user_data.email).first()
    
    if user_data.username:
        existing_user = existing_user or db.query(User).filter(User.username == user_data.username).first()
    
    if user_data.github_id:
        existing_user = existing_user or db.query(User).filter(User.github_id == user_data.github_id).first()
    
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")
    
    # Create new user
    user_id = str(uuid.uuid4())
    api_key = auth_service.generate_api_key()
    
    user = User(
        id=user_id,
        email=user_data.email,
        username=user_data.username,
        github_id=user_data.github_id,
        api_key=api_key,
        is_active=True
    )
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    return UserResponse.from_orm(user)

@router.post("/api-key", response_model=ApiKeyResponse)
async def generate_api_key(db: Session = Depends(get_db)):
    """Generate a new API key for anonymous usage"""
    
    user_id = str(uuid.uuid4())
    api_key = auth_service.generate_api_key()
    
    user = User(
        id=user_id,
        api_key=api_key,
        is_active=True
    )
    
    db.add(user)
    db.commit()
    
    return ApiKeyResponse(
        api_key=api_key,
        message="API key generated successfully. Keep this key safe!"
    )

@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(require_auth)):
    """Get current user information"""
    return UserResponse.from_orm(current_user)

@router.post("/refresh-api-key", response_model=ApiKeyResponse)
async def refresh_api_key(
    current_user: User = Depends(require_auth),
    db: Session = Depends(get_db)
):
    """Refresh the current user's API key"""
    
    new_api_key = auth_service.generate_api_key()
    current_user.api_key = new_api_key
    
    db.commit()
    
    return ApiKeyResponse(
        api_key=new_api_key,
        message="API key refreshed successfully"
    )

@router.get("/usage")
async def get_usage_stats(
    current_user: User = Depends(require_auth),
    db: Session = Depends(get_db)
):
    """Get usage statistics for the current user"""
    
    # Count user's assets and generations
    from ..models import Asset, GenerationRequest
    
    user_assets = db.query(Asset).filter(Asset.id.like(f"%{current_user.id[:8]}%")).count()
    user_generations = db.query(GenerationRequest).filter(GenerationRequest.user_id == current_user.id).count()
    
    # Rate limiting info
    now = datetime.utcnow()
    reset_time = current_user.rate_limit_reset or now
    requests_remaining = max(0, 60 - current_user.requests_count) if reset_time > now else 60
    
    return {
        "user_id": current_user.id,
        "total_assets": user_assets,
        "total_generations": user_generations,
        "rate_limit": {
            "requests_remaining": requests_remaining,
            "reset_time": reset_time.isoformat(),
            "limit_per_hour": 60
        },
        "account_created": current_user.created_at.isoformat()
    }

@router.delete("/account")
async def delete_account(
    current_user: User = Depends(require_auth),
    db: Session = Depends(get_db)
):
    """Delete the current user's account and associated data"""
    
    # Delete user's assets (optional - you might want to keep them)
    # from ..models import Asset
    # user_assets = db.query(Asset).filter(Asset.id.like(f"%{current_user.id[:8]}%")).all()
    # for asset in user_assets:
    #     try:
    #         Path(asset.file_path).unlink(missing_ok=True)
    #     except:
    #         pass
    #     db.delete(asset)
    
    # Delete user
    db.delete(current_user)
    db.commit()
    
    return {"message": "Account deleted successfully"}

# Rate limiting dependency
async def check_rate_limit(
    current_user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Check rate limiting for API requests"""
    
    if not current_user:
        # Anonymous users have stricter limits
        return True
    
    now = datetime.utcnow()
    
    # Reset counter if hour has passed
    if not current_user.rate_limit_reset or current_user.rate_limit_reset <= now:
        current_user.rate_limit_reset = now + timedelta(hours=1)
        current_user.requests_count = 0
    
    # Check if user has exceeded limit
    if current_user.requests_count >= 60:  # 60 requests per hour
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded. Please wait before making more requests."
        )
    
    # Increment counter
    current_user.requests_count += 1
    db.commit()
    
    return True
