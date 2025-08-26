# AI Graphical Asset Generator - Backend

A powerful Python backend for the AI Graphical Asset Generator, providing AI-powered asset generation, dataset management, and game engine integration.

## 🚀 Features

- **AI Asset Generation**: Generate graphics using multiple AI providers (OpenAI DALL-E, Stability AI, Replicate)
- **Pre-existing Datasets**: Curated asset collections for immediate use
- **Engine Compatibility**: Export assets optimized for Unity, Unreal Engine, and Godot
- **GitHub Integration**: Sync assets to your repository with automated branching
- **Authentication & Rate Limiting**: Secure API access with usage controls
- **Batch Downloads**: Export individual assets or complete collections
- **Real-time Generation**: Fast asset creation with multiple quality options

## 📋 Requirements

- Python 3.8+
- FastAPI
- SQLAlchemy
- PIL/Pillow
- Various AI service libraries

## 🛠️ Quick Setup

1. **Clone and navigate to backend**:
   ```bash
   cd backend
   ```

2. **Run the setup script**:
   ```bash
   python setup.py
   ```

3. **Configure API keys** in `.env`:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   STABILITY_AI_KEY=your_stability_ai_key_here
   REPLICATE_API_TOKEN=your_replicate_api_token_here
   GITHUB_TOKEN=your_github_token_here
   ```

4. **Start the server**:
   ```bash
   python main.py
   ```

5. **Visit**: http://localhost:8000/docs for API documentation

## 🔧 Manual Setup

If you prefer manual setup:

```bash
# Install dependencies
pip install -r requirements.txt

# Copy environment template
cp .env.example .env

# Edit .env with your API keys
# (Use your preferred editor)

# Initialize database and create directories
python -c "
from app.database import engine
from app.models import Base
import os

# Create storage directories
os.makedirs('storage/uploads', exist_ok=True)
os.makedirs('storage/assets', exist_ok=True) 
os.makedirs('storage/datasets', exist_ok=True)
os.makedirs('storage/exports', exist_ok=True)

# Create database tables
Base.metadata.create_all(bind=engine)
print('Setup complete!')
"

# Start server
python main.py
```

## 🔑 API Keys Setup

### OpenAI API Key (for DALL-E 3)
1. Visit https://platform.openai.com/api-keys
2. Create a new API key
3. Add to `.env`: `OPENAI_API_KEY=sk-...`

### Stability AI Key (for Stable Diffusion)
1. Visit https://platform.stability.ai/account/keys
2. Create a new API key
3. Add to `.env`: `STABILITY_AI_KEY=sk-...`

### Replicate API Token (for Flux models)
1. Visit https://replicate.com/account/api-tokens
2. Create a new token
3. Add to `.env`: `REPLICATE_API_TOKEN=r8_...`

### GitHub Token (for repository integration)
1. Visit https://github.com/settings/tokens
2. Create a Personal Access Token with `repo` permissions
3. Add to `.env`: `GITHUB_TOKEN=ghp_...`

## 🎯 API Endpoints

### Asset Generation
- `POST /api/generate-asset` - Generate new asset with AI
- `POST /api/imagegen` - Legacy compatibility endpoint
- `GET /api/models` - Available AI models
- `GET /api/styles` - Available art styles
- `GET /api/categories` - Asset categories

### Asset Management
- `GET /api/assets/` - List generated assets
- `GET /api/assets/{id}` - Get specific asset
- `DELETE /api/assets/{id}` - Delete asset
- `GET /api/assets/datasets/list` - Available datasets
- `GET /api/assets/stats` - Generation statistics

### Downloads & Exports
- `GET /api/downloads/asset/{id}` - Download individual asset
- `GET /api/downloads/dataset/{category}` - Download dataset
- `GET /api/downloads/all-assets` - Download all assets
- `POST /api/downloads/export-for-engine` - Engine-specific exports

### GitHub Integration
- `GET /api/github/repo-info` - Repository information
- `GET /api/github/url` - Repository URL
- `POST /api/github/sync-assets` - Sync assets to repo
- `GET /api/github/branches` - List branches
- `GET /api/github/commits` - Recent commits

### Authentication
- `POST /api/auth/api-key` - Generate API key
- `POST /api/auth/register` - Register user
- `GET /api/auth/me` - Current user info
- `GET /api/auth/usage` - Usage statistics

## 🎮 Game Engine Integration

### Unity
```csharp
// Assets are ready to use immediately
// Drag PNG files into your Assets folder
// Sprites are configured for 2D/UI use
```

### Unreal Engine
```cpp
// Import via Content Browser
// Textures are optimized for materials
// Use for UI widgets or 3D object texturing
```

### Godot
```gdscript
# Place assets in res://assets/
# Import settings are included
# Ready for 2D scenes and UI
```

## 🐳 Docker Deployment

```bash
# Build image
docker build -t genart-backend .

# Run container
docker run -p 8000:8000 --env-file .env genart-backend

# With volume for persistent storage
docker run -p 8000:8000 --env-file .env -v $(pwd)/storage:/app/storage genart-backend
```

## 🌐 Production Deployment

### Environment Variables
```env
# Production settings
DEBUG=False
HOST=0.0.0.0
PORT=8000

# Database (for production, use PostgreSQL)
DATABASE_URL=postgresql://user:password@localhost/genart_db

# Redis for rate limiting
REDIS_URL=redis://localhost:6379

# Security
SECRET_KEY=your-production-secret-key
```

### Reverse Proxy (Nginx)
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /static/ {
        alias /path/to/storage/;
        expires 1y;
    }
}
```

## 🔧 Development

### Running in Development Mode
```bash
# With auto-reload
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Debug mode
DEBUG=True python main.py
```

### Testing
```bash
# Install test dependencies
pip install pytest pytest-asyncio httpx

# Run tests
pytest tests/
```

## 📊 Monitoring

The backend provides several monitoring endpoints:

- `/health` - Health check with database status
- `/api/assets/stats` - Asset generation statistics
- `/api/auth/usage` - Per-user usage stats

## ⚠️ Important Notes

1. **AI Service Fallbacks**: If AI services are unavailable, the backend generates high-quality placeholder images
2. **Rate Limiting**: 60 requests per hour per API key (configurable)
3. **File Storage**: Assets stored locally in `storage/` directory
4. **Database**: Uses SQLite by default, PostgreSQL recommended for production
5. **CORS**: Configured for your frontend URL

## 🆘 Troubleshooting

### Common Issues

**Import errors**:
```bash
# Ensure you're in the backend directory
cd backend
python main.py
```

**Database errors**:
```bash
# Reinitialize database
python -c "from app.models import Base; from app.database import engine; Base.metadata.create_all(bind=engine)"
```

**Permission errors**:
```bash
# Ensure storage directory permissions
chmod -R 755 storage/
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is part of the AI Graphical Asset Generator.
See the main repository for license information.

## 🔗 Links

- **Frontend**: https://genart-palette-play.lovable.app/
- **Repository**: https://github.com/Affanalikhan/genart-palette-play
- **Issues**: https://github.com/Affanalikhan/genart-palette-play/issues

---

Built with ❤️ using FastAPI, SQLAlchemy, and AI magic ✨
