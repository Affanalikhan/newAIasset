# 🎨 GenArt Palette Play

**A Professional AI-Powered Game Asset Generation Platform**

GenArt Palette Play is a comprehensive web application that combines multiple AI image generation services with intelligent placeholder matching to create high-quality game assets instantly. Built with modern web technologies and featuring a robust backend API, it's designed for game developers, artists, and content creators who need rapid asset prototyping and generation.

![GenArt Palette Play](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)
![Python](https://img.shields.io/badge/Python-3.11+-blue)
![React](https://img.shields.io/badge/React-18.3+-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8+-blue)

## 🚀 Features

### 🤖 **Multi-AI Generation Engine**
- **Google Gemini Nano Banana** - Fast & efficient image generation
- **Google Gemini Nano Banana Pro** - Professional quality with advanced reasoning
- **Stability AI SD3** - High-quality Stable Diffusion 3
- **OpenAI DALL-E 3** - Creative and detailed generation
- **OpenRouter Integration** - Alternative Gemini access
- **AIMLAPI (Flux Models)** - Additional generation options
- **Local Stable Diffusion** - GPU-accelerated local generation
- **Intelligent Fallback System** - Automatic model switching for reliability

### ⚡ **Smart Asset Management**
- **Instant Placeholder Matching** - 2000+ pre-loaded game assets
- **Real-time Generation** - Live AI asset creation
- **Category-based Organization** - Characters, Environments, Props, UI, Textures, VFX
- **Style Customization** - Pixel art, Realistic, Cartoon, Fantasy, Sci-fi, Low-poly, Painterly, Minimalist
- **Flexible Dimensions** - Multiple resolution options (512x512 to 1024x1024)
- **Asset Library** - Browse and manage generated assets

### 🎯 **Performance Optimizations**
- **Priority System** - Placeholders first, then AI generation
- **Caching Layer** - 10-minute asset cache for performance
- **Lazy Loading** - Efficient resource management
- **Timeout Handling** - Robust error recovery
- **Progress Tracking** - Real-time generation status

### 🔧 **Developer Features**
- **RESTful API** - Complete backend API for integration
- **Asset Downloads** - ZIP export functionality
- **Dataset Management** - Bulk asset operations
- **Performance Monitoring** - Built-in analytics
- **Error Handling** - Comprehensive error management
- **CORS Support** - Cross-origin resource sharing

## 🏗️ **Architecture**

### **Frontend Stack**
- **React 18.3+** - Modern React with hooks
- **TypeScript 5.8+** - Type-safe development
- **Vite** - Lightning-fast build tool
- **Tailwind CSS** - Utility-first styling
- **Radix UI** - Accessible component primitives
- **React Router** - Client-side routing
- **TanStack Query** - Server state management
- **Sonner** - Toast notifications
- **Lucide React** - Beautiful icons

### **Backend Stack**
- **FastAPI** - High-performance Python web framework
- **Uvicorn** - ASGI server with auto-reload
- **Pydantic** - Data validation and serialization
- **Python-dotenv** - Environment variable management
- **Pillow (PIL)** - Image processing
- **Requests** - HTTP client library

### **AI Integration**
- **Google Generative AI SDK** - Official Gemini integration
- **PyTorch** - Deep learning framework
- **Diffusers** - Hugging Face diffusion models
- **Transformers** - Pre-trained model library
- **Accelerate** - Distributed training utilities

### **Development Tools**
- **ESLint** - Code linting
- **TypeScript ESLint** - TypeScript-specific linting
- **Autoprefixer** - CSS vendor prefixing
- **Concurrently** - Run multiple commands
- **Lovable Tagger** - Component tagging

## 📦 **Installation**

### **Prerequisites**
- **Node.js 18+** - JavaScript runtime
- **Python 3.11+** - Backend runtime
- **Git** - Version control

### **Quick Start**

1. **Clone the Repository**
   ```bash
   git clone https://github.com/yourusername/genart-palette-play.git
   cd genart-palette-play
   ```

2. **Install Frontend Dependencies**
   ```bash
   npm install
   ```

3. **Install Backend Dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   cd ..
   ```

4. **Configure Environment Variables**
   ```bash
   # Copy the example environment file
   cp backend/.env.example backend/.env
   
   # Edit backend/.env with your API keys
   ```

5. **Start Development Servers**
   ```bash
   # Option 1: Start both servers simultaneously
   npm run dev
   
   # Option 2: Start servers separately
   npm run dev:backend    # Backend on port 8000
   npm run dev:frontend   # Frontend on port 8080
   ```

6. **Access the Application**
   - Frontend: http://localhost:8080
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

## 🔑 **API Configuration**

Create a `backend/.env` file with your API keys:

```env
# AI Service API Keys
GOOGLE_API_KEY=your_google_gemini_api_key_here
OPENROUTER_API_KEY=your_openrouter_api_key_here
STABILITY_API_KEY=your_stability_ai_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
AIML_API_KEY=your_aiml_api_key_here

# Configuration
STABILITY_ENGINE=sd3
MONGODB_URL=mongodb://localhost:27017
MONGODB_DB_NAME=genart_assets
```

### **Getting API Keys**
- **Google Gemini**: [Google AI Studio](https://ai.google.dev/)
- **Stability AI**: [Stability AI Platform](https://platform.stability.ai/)
- **OpenAI**: [OpenAI Platform](https://platform.openai.com/)
- **OpenRouter**: [OpenRouter](https://openrouter.ai/)
- **AIMLAPI**: [AIMLAPI](https://aimlapi.com/)

## 🎮 **Usage**

### **Basic Asset Generation**

1. **Select Category** - Choose from Characters, Environments, Props, UI, Textures, or VFX
2. **Choose AI Model** - Select your preferred generation engine
3. **Describe Asset** - Enter a detailed description
4. **Set Style & Dimensions** - Customize appearance and size
5. **Generate** - Click to create your asset

### **Real-Time Generation**

Use the Real-Time Generator for unique, one-of-a-kind assets:
- Instant placeholder matching for common terms
- Live AI generation for custom requests
- Progress tracking and error handling

### **Asset Management**

- **Browse Library** - View all generated assets
- **Download Assets** - Export individual or bulk assets
- **Organize by Category** - Filter and sort assets
- **Performance Monitoring** - Track generation metrics

## 🔌 **API Endpoints**

### **Image Generation**
```http
POST /api/imagegen
Content-Type: application/json

{
  "prompt": "A magical sword with glowing runes",
  "width": 512,
  "height": 512,
  "model": "sd3"
}
```

### **Available Assets**
```http
GET /api/available-assets?page=1&limit=20&search=knight
```

### **Asset Library**
```http
GET /api/assets
```

### **Dataset Management**
```http
GET /api/datasets
POST /api/datasets/populate
GET /api/datasets/all-files?offset=0&limit=100
```

### **Downloads**
```http
GET /api/downloads/all-assets
GET /api/datasets/{name}/download
```

## 🎨 **Asset Categories**

### **Characters**
- Heroes, villains, NPCs
- Fantasy, sci-fi, modern themes
- Various art styles and poses

### **Environments**
- Landscapes, interiors, backgrounds
- Different biomes and settings
- Atmospheric and mood-based

### **Props**
- Weapons, tools, items
- Interactive objects
- Collectibles and power-ups

### **UI Elements**
- Buttons, icons, panels
- HUD components
- Menu and interface elements

### **Textures**
- Seamless patterns
- Material surfaces
- Procedural textures

### **VFX**
- Particle effects
- Explosions, magic, energy
- Environmental effects

## 🎯 **Art Styles**

- **Pixel Art** - Retro 16-bit inspired
- **Realistic** - Photorealistic rendering
- **Cartoon** - Vibrant and stylized
- **Fantasy** - Magical and mystical
- **Sci-Fi** - Futuristic and technological
- **Low Poly** - Geometric 3D style
- **Painterly** - Digital painting aesthetic
- **Minimalist** - Clean and simple

## 📊 **Performance Features**

### **Intelligent Caching**
- 10-minute asset cache
- Placeholder image optimization
- API response caching

### **Error Handling**
- Automatic fallback between AI models
- Timeout management (45-300 seconds)
- Graceful degradation to placeholders

### **Monitoring**
- Real-time generation tracking
- Performance metrics
- Error logging and reporting

## 🚀 **Deployment**

### **Production Build**
```bash
# Build frontend
npm run build

# Start production backend
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

### **Docker Deployment**
```dockerfile
# Frontend
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Backend
FROM python:3.11-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install -r requirements.txt
COPY backend/ .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### **Environment Variables for Production**
```env
NODE_ENV=production
VITE_API_BASE=https://your-api-domain.com
```

## 🧪 **Testing**

### **Frontend Testing**
```bash
npm run lint          # ESLint checking
npm run type-check    # TypeScript validation
```

### **Backend Testing**
```bash
cd backend
python test-backend.py    # API endpoint testing
```

### **API Testing**
Use the included `test-api-connection.html` for manual API testing.

## 🤝 **Contributing**

1. **Fork the Repository**
2. **Create Feature Branch** (`git checkout -b feature/amazing-feature`)
3. **Commit Changes** (`git commit -m 'Add amazing feature'`)
4. **Push to Branch** (`git push origin feature/amazing-feature`)
5. **Open Pull Request**

### **Development Guidelines**
- Follow TypeScript best practices
- Use ESLint configuration
- Write descriptive commit messages
- Test API endpoints thoroughly
- Update documentation for new features

## 📝 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 **Acknowledgments**

- **Google Gemini** - Advanced AI image generation
- **Stability AI** - Stable Diffusion models
- **OpenAI** - DALL-E 3 integration
- **Radix UI** - Accessible component library
- **Tailwind CSS** - Utility-first CSS framework
- **FastAPI** - High-performance web framework

## 📞 **Support**

- **Documentation**: Check the `/docs` endpoint when running
- **Issues**: Create GitHub issues for bugs
- **Discussions**: Use GitHub Discussions for questions
- **API Reference**: Visit `/docs` on your running backend

## 🔮 **Roadmap**

- [ ] **Advanced Editing Tools** - In-browser image editing
- [ ] **Batch Generation** - Multiple assets at once
- [ ] **Custom Model Training** - User-specific models
- [ ] **Collaboration Features** - Team asset sharing
- [ ] **Plugin System** - Third-party integrations
- [ ] **Mobile App** - iOS and Android versions
- [ ] **Advanced Analytics** - Usage insights and metrics
- [ ] **Asset Marketplace** - Community asset sharing

---

**Built with ❤️ for the game development community**

*GenArt Palette Play - Where AI meets creativity in game asset generation*
