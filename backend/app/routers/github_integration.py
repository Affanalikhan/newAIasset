from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import base64
import httpx
from pathlib import Path
from datetime import datetime

from ..database import get_db
from ..models import Asset, GitHubIntegrationRequest

router = APIRouter()

class GitHubService:
    def __init__(self):
        self.token = os.getenv("GITHUB_TOKEN")
        self.repo_owner = os.getenv("GITHUB_REPO_OWNER", "Affanalikhan")
        self.repo_name = os.getenv("GITHUB_REPO_NAME", "genart-palette-play")
        self.base_url = "https://api.github.com"
    
    async def get_repo_info(self):
        """Get repository information"""
        if not self.token:
            return {"error": "GitHub token not configured"}
        
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/repos/{self.repo_owner}/{self.repo_name}",
                headers={"Authorization": f"token {self.token}"}
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                return {"error": "Failed to fetch repository information"}
    
    async def create_branch(self, branch_name: str, from_branch: str = "main"):
        """Create a new branch for asset updates"""
        if not self.token:
            raise HTTPException(status_code=400, detail="GitHub token not configured")
        
        async with httpx.AsyncClient() as client:
            # Get the SHA of the base branch
            ref_response = await client.get(
                f"{self.base_url}/repos/{self.repo_owner}/{self.repo_name}/git/ref/heads/{from_branch}",
                headers={"Authorization": f"token {self.token}"}
            )
            
            if ref_response.status_code != 200:
                raise HTTPException(status_code=400, detail="Failed to get base branch reference")
            
            base_sha = ref_response.json()["object"]["sha"]
            
            # Create new branch
            create_response = await client.post(
                f"{self.base_url}/repos/{self.repo_owner}/{self.repo_name}/git/refs",
                headers={"Authorization": f"token {self.token}"},
                json={
                    "ref": f"refs/heads/{branch_name}",
                    "sha": base_sha
                }
            )
            
            if create_response.status_code == 201:
                return create_response.json()
            else:
                raise HTTPException(status_code=400, detail="Failed to create branch")
    
    async def upload_asset_to_repo(self, asset: Asset, branch: str = "main", folder_path: str = "backend/storage/assets"):
        """Upload an asset file to the GitHub repository"""
        if not self.token:
            raise HTTPException(status_code=400, detail="GitHub token not configured")
        
        file_path = Path(asset.file_path)
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="Asset file not found")
        
        # Read file content and encode to base64
        with open(file_path, "rb") as f:
            file_content = base64.b64encode(f.read()).decode("utf-8")
        
        # Generate GitHub file path
        filename = f"{asset.category}_{asset.style}_{asset.id[:8]}.png"
        github_path = f"{folder_path}/{filename}"
        
        async with httpx.AsyncClient() as client:
            # Check if file exists
            check_response = await client.get(
                f"{self.base_url}/repos/{self.repo_owner}/{self.repo_name}/contents/{github_path}",
                headers={"Authorization": f"token {self.token}"},
                params={"ref": branch}
            )
            
            # Prepare commit data
            commit_data = {
                "message": f"Add generated asset: {asset.prompt[:50]}",
                "content": file_content,
                "branch": branch
            }
            
            # If file exists, add SHA for update
            if check_response.status_code == 200:
                commit_data["sha"] = check_response.json()["sha"]
            
            # Upload/update file
            upload_response = await client.put(
                f"{self.base_url}/repos/{self.repo_owner}/{self.repo_name}/contents/{github_path}",
                headers={"Authorization": f"token {self.token}"},
                json=commit_data
            )
            
            if upload_response.status_code in [200, 201]:
                return upload_response.json()
            else:
                raise HTTPException(status_code=400, detail="Failed to upload asset to GitHub")
    
    async def sync_assets_to_repo(self, assets: List[Asset], branch: str = "generated-assets"):
        """Sync multiple assets to a GitHub branch"""
        results = []
        
        # Create branch if it doesn't exist
        try:
            await self.create_branch(branch)
        except:
            pass  # Branch might already exist
        
        for asset in assets:
            try:
                result = await self.upload_asset_to_repo(asset, branch)
                results.append({
                    "asset_id": asset.id,
                    "status": "success",
                    "github_url": result["content"]["html_url"]
                })
            except Exception as e:
                results.append({
                    "asset_id": asset.id,
                    "status": "error",
                    "error": str(e)
                })
        
        return results

github_service = GitHubService()

@router.get("/repo-info")
async def get_repo_info():
    """Get information about the connected GitHub repository"""
    
    repo_info = await github_service.get_repo_info()
    
    if "error" in repo_info:
        return JSONResponse(
            status_code=400,
            content={"error": repo_info["error"]}
        )
    
    return {
        "name": repo_info["name"],
        "full_name": repo_info["full_name"],
        "description": repo_info["description"],
        "html_url": repo_info["html_url"],
        "clone_url": repo_info["clone_url"],
        "stars": repo_info["stargazers_count"],
        "forks": repo_info["forks_count"],
        "language": repo_info["language"],
        "updated_at": repo_info["updated_at"]
    }

@router.get("/url")
async def get_github_url():
    """Get the GitHub repository URL"""
    return {
        "url": f"https://github.com/{github_service.repo_owner}/{github_service.repo_name}",
        "owner": github_service.repo_owner,
        "repo": github_service.repo_name
    }

@router.post("/sync-assets")
async def sync_assets(
    request: GitHubIntegrationRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Sync assets to GitHub repository"""
    
    if request.action == "push_assets":
        if not request.asset_ids:
            raise HTTPException(status_code=400, detail="Asset IDs required for push_assets action")
        
        # Get assets to sync
        assets = db.query(Asset).filter(Asset.id.in_(request.asset_ids)).all()
        
        if not assets:
            raise HTTPException(status_code=404, detail="No assets found with provided IDs")
        
        # Use provided branch name or default
        branch_name = request.branch_name or "generated-assets"
        
        # Sync assets in background
        background_tasks.add_task(
            _sync_assets_background,
            assets,
            branch_name,
            request.commit_message
        )
        
        return {
            "message": f"Syncing {len(assets)} assets to GitHub branch '{branch_name}'",
            "status": "started",
            "branch": branch_name,
            "assets_count": len(assets)
        }
    
    elif request.action == "create_branch":
        if not request.branch_name:
            raise HTTPException(status_code=400, detail="Branch name required for create_branch action")
        
        try:
            result = await github_service.create_branch(request.branch_name)
            return {
                "message": f"Branch '{request.branch_name}' created successfully",
                "branch_url": result["url"],
                "ref": result["ref"]
            }
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to create branch: {str(e)}")
    
    elif request.action == "sync":
        # Sync all generated assets
        assets = db.query(Asset).filter(Asset.is_generated == True).all()
        
        if not assets:
            return {"message": "No generated assets to sync"}
        
        branch_name = request.branch_name or "generated-assets"
        
        background_tasks.add_task(
            _sync_assets_background,
            assets,
            branch_name,
            request.commit_message or "Sync all generated assets"
        )
        
        return {
            "message": f"Syncing all {len(assets)} generated assets to GitHub",
            "status": "started",
            "branch": branch_name,
            "assets_count": len(assets)
        }
    
    else:
        raise HTTPException(status_code=400, detail="Invalid action. Use 'sync', 'push_assets', or 'create_branch'")

@router.get("/branches")
async def get_branches():
    """Get list of repository branches"""
    
    if not github_service.token:
        raise HTTPException(status_code=400, detail="GitHub token not configured")
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{github_service.base_url}/repos/{github_service.repo_owner}/{github_service.repo_name}/branches",
            headers={"Authorization": f"token {github_service.token}"}
        )
        
        if response.status_code == 200:
            branches = response.json()
            return {
                "branches": [
                    {
                        "name": branch["name"],
                        "protected": branch["protected"],
                        "commit_sha": branch["commit"]["sha"],
                        "commit_url": branch["commit"]["url"]
                    }
                    for branch in branches
                ]
            }
        else:
            raise HTTPException(status_code=400, detail="Failed to fetch branches")

@router.get("/commits")
async def get_recent_commits(branch: str = "main", limit: int = 10):
    """Get recent commits from a branch"""
    
    if not github_service.token:
        raise HTTPException(status_code=400, detail="GitHub token not configured")
    
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{github_service.base_url}/repos/{github_service.repo_owner}/{github_service.repo_name}/commits",
            headers={"Authorization": f"token {github_service.token}"},
            params={"sha": branch, "per_page": limit}
        )
        
        if response.status_code == 200:
            commits = response.json()
            return {
                "commits": [
                    {
                        "sha": commit["sha"][:7],
                        "message": commit["commit"]["message"],
                        "author": commit["commit"]["author"]["name"],
                        "date": commit["commit"]["author"]["date"],
                        "url": commit["html_url"]
                    }
                    for commit in commits
                ]
            }
        else:
            raise HTTPException(status_code=400, detail="Failed to fetch commits")

async def _sync_assets_background(assets: List[Asset], branch_name: str, commit_message: Optional[str]):
    """Background task to sync assets to GitHub"""
    
    try:
        results = await github_service.sync_assets_to_repo(assets, branch_name)
        
        # Log results (in production, you might want to store this in database or send notifications)
        success_count = sum(1 for r in results if r["status"] == "success")
        error_count = len(results) - success_count
        
        print(f"GitHub sync completed: {success_count} successful, {error_count} errors")
        
        return results
        
    except Exception as e:
        print(f"GitHub sync failed: {e}")
        return {"error": str(e)}

@router.post("/webhook")
async def github_webhook(payload: dict):
    """Handle GitHub webhook events"""
    
    # Handle different webhook events
    event_type = payload.get("action", "unknown")
    
    if event_type == "push":
        # Handle push events - you could trigger asset regeneration or sync
        return {"message": "Push event received", "status": "processed"}
    
    elif event_type == "pull_request":
        # Handle PR events - you could validate assets or run checks
        return {"message": "Pull request event received", "status": "processed"}
    
    else:
        return {"message": f"Webhook event '{event_type}' received", "status": "ignored"}

@router.get("/integration-status")
async def get_integration_status():
    """Get the status of GitHub integration"""
    
    has_token = bool(github_service.token)
    
    if not has_token:
        return {
            "status": "not_configured",
            "message": "GitHub token not provided",
            "setup_instructions": [
                "1. Create a GitHub Personal Access Token",
                "2. Add GITHUB_TOKEN to your .env file",
                "3. Ensure token has 'repo' permissions",
                "4. Restart the backend server"
            ]
        }
    
    # Test GitHub connection
    try:
        repo_info = await github_service.get_repo_info()
        if "error" in repo_info:
            return {
                "status": "error", 
                "message": repo_info["error"]
            }
        
        return {
            "status": "connected",
            "message": "GitHub integration is working",
            "repository": {
                "name": repo_info["name"],
                "url": repo_info["html_url"],
                "private": repo_info["private"]
            }
        }
        
    except Exception as e:
        return {
            "status": "error",
            "message": f"GitHub connection failed: {str(e)}"
        }
