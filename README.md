# AI Ant Swarm with Real-time Collaboration & Consensus Building

An advanced AI agent swarm application featuring real-time collaboration, consensus building, and multi-agent discussions. Agents can debate, build consensus, and work together to solve complex problems through structured interactions and AI-powered analysis.

## 🎯 Project Overview

The AI Ant Swarm is a sophisticated multi-agent system that enables AI agents to collaborate, debate, and reach consensus on complex topics. Unlike simple chatbot interfaces, this application creates a dynamic environment where multiple AI agents can interact with each other, building upon ideas, challenging assumptions, and working toward collective solutions.

### Key Innovations
- **Real-time Multi-Agent Collaboration**: Agents interact with each other in structured rounds
- **AI-Powered Analysis**: Claude generates comprehensive summaries and conclusions
- **Modal-Based UI**: Space-efficient design with expandable content
- **Flexible Discussion Modes**: 5 different collaboration styles for various use cases
- **Secure API Management**: Server-side key handling with fallback systems

## 🚀 Features

### Core Features
- **Multiple AI Agents**: Create and configure multiple AI agents with different models and parameters
- **Real-time Collaboration**: Agents can interact, debate, and build on each other's ideas
- **Discussion Modes**: Choose from 5 different collaboration styles
- **Consensus Building**: Agents vote and work toward agreement
- **Live Visualization**: Real-time view of agent interactions and status
- **Modal Conclusions**: Space-efficient display of AI-generated analysis
- **Collapsible Panels**: Customizable interface with expandable sections

### Discussion Types
1. **Standard**: Independent agent responses with Claude summarization
2. **Debate**: Agents argue different perspectives in structured rounds
3. **Consensus**: Agents work toward finding common ground and agreement
4. **Iterative**: Agents build upon and refine each other's ideas
5. **Collaborative**: Agents work together on shared solutions

### Technical Features
- **Server-side API Management**: Secure API key handling with .env support
- **Fallback Systems**: Graceful degradation if server is unavailable
- **Real-time Status Updates**: Live indicators of agent thinking, responding, and voting
- **Discussion Timeline**: Visual history of agent interactions
- **Voting System**: Built-in voting mechanisms for consensus building
- **Markdown Support**: Rich text formatting in AI responses
- **Mobile-Responsive**: Works on desktop and mobile devices

## 🏗️ Project Structure

```
ai-ant-swarm/
├── 📁 clients/                 # API client modules
│   ├── claude.js              # Anthropic Claude API client
│   └── openai.js              # OpenAI API client
├── 📁 config/                 # Configuration files
│   ├── config.js              # Default model configurations
│   └── keys.js                # API key management
├── 📁 models/                 # Data models
│   └── Ant.js                 # Agent data structure
├── 📁 services/               # Core business logic
│   ├── antService.js          # Agent management
│   ├── chatService.js         # Single-agent chat
│   ├── collaborationService.js # Multi-agent discussions
│   ├── htmlService.js         # DOM manipulation utilities
│   └── swarmService.js        # Parallel agent execution
├── 📁 stores/                 # Data storage
│   ├── antsStore.js           # Agent data storage
│   └── chatStore.js           # Chat history storage
├── 📁 styles/                 # CSS styling
│   └── main.css               # Main stylesheet
├── 📁 utils/                  # Utility functions
│   ├── antUtils.js            # Agent utilities
│   ├── claudeTools.js         # Claude-specific tools
│   ├── markdownParser.js      # Markdown rendering
│   └── toolRuntime.js         # Tool execution runtime
├── 📄 index.html              # Main application interface
├── 📄 app.js                  # Client-side application logic
├── 📄 server.js               # Express.js server
├── 📄 package.json            # Node.js dependencies
├── 📄 .env-sample             # Environment variables template
├── 📄 requirements.txt        # Python dependencies
├── 📄 test_api_keys.py        # API key testing script
├── 📄 create-env.py           # Interactive .env creation
├── 📄 check-models.py         # Model availability checker
└── 📄 README.md               # This file
```

### File Descriptions

**Frontend (Client-side)**
- `index.html`: Main application interface with three-panel layout
- `app.js`: Core application logic, event handling, and UI coordination
- `styles/main.css`: Complete styling with responsive design and animations

**Backend (Server-side)**
- `server.js`: Express.js server for API proxying and key management
- `package.json`: Node.js dependencies and scripts

**API Clients**
- `clients/openai.js`: OpenAI API integration with error handling
- `clients/claude.js`: Anthropic Claude API integration

**Core Services**
- `services/collaborationService.js`: Multi-agent discussion orchestration
- `services/swarmService.js`: Parallel agent execution for standard mode
- `services/htmlService.js`: DOM manipulation and UI updates
- `services/antService.js`: Agent creation and management

**Configuration & Storage**
- `config/config.js`: Default model configurations
- `config/keys.js`: API key loading and management
- `stores/antsStore.js`: In-memory agent data storage
- `stores/chatStore.js`: Chat history management

**Utilities**
- `utils/markdownParser.js`: Markdown to HTML conversion
- `utils/antUtils.js`: Agent-related utility functions

**Testing & Setup**
- `test_api_keys.py`: Python script to test API keys
- `create-env.py`: Interactive .env file creation
- `check-models.py`: Check available AI models
- `requirements.txt`: Python dependencies

## 🛠️ Setup & Installation

### Prerequisites
- **Node.js** (v14 or higher)
- **Python** (v3.7 or higher) - for testing scripts
- **OpenAI API key** (required)
- **Anthropic API key** (required, for Claude integration)

### Step-by-Step Installation

#### 1. Clone the Repository
```bash
git clone <repository-url>
cd <cloned directory>>
```

#### 2. Install Node.js Dependencies
```bash
# Install all dependencies
npm install

# Or use the convenience script
npm run install-deps
```

#### 3. Install Python Dependencies (for testing)
```bash
# Install Python packages
pip install -r requirements.txt

# Or create a virtual environment (recommended)
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

#### 4. Configure API Keys

**Option A: Interactive Setup (Recommended)**
```bash
# Run the interactive .env creation script
python create-env.py
```

**Option B: Manual Setup**
```bash
# Copy the sample environment file
cp .env-sample .env

# Edit .env and add your API keys (remove quotes!)
OPENAI_API_KEY=your-openai-api-key-here
ANTHROPIC_API_KEY=your-anthropic-api-key-here
```

**Important**: Remove quotes around your API keys in the .env file!

#### 5. Test API Keys
```bash
# Test your API keys
python test_api_keys.py

# Check available models
python check-models.py
```

#### 6. Start the Application

**Development Mode (with auto-restart)**
```bash
npm run dev
```

**Production Mode**
```bash
npm start
```

#### 7. Open the Application
- Navigate to `http://localhost:3000` in your browser
- The app will automatically load your API keys from the server

### Alternative Setup (Client-side only)

If you prefer to run without a server:

1. Open `index.html` directly in a web browser
2. Enter your API keys when prompted by the modal
3. Keys will be stored in localStorage for future use

## 🎯 Usage Guide

### Basic Usage

1. **Create Agents**: Click "Add New Ant" to create AI agents
2. **Configure Agents**: Set names, models, and parameters for each agent
3. **Select Discussion Mode**: Choose how agents should interact
4. **Set Discussion Parameters**: Configure rounds, token limits, and word limits
5. **Ask Questions**: Type your problem or question in the chat area
6. **Watch Collaboration**: See agents work together in real-time
7. **View Conclusions**: Click on conclusion cards to see detailed analysis

### Discussion Modes Explained

#### Standard Mode
- **Behavior**: Agents respond independently
- **Analysis**: Claude provides concise summary of all responses
- **Best for**: Quick answers, diverse perspectives, simple problem-solving
- **UI**: Compact conclusion cards with modal details

#### Debate Mode
- **Behavior**: Agents argue different viewpoints in structured rounds
- **Analysis**: Claude analyzes arguments, identifies strongest points, provides recommendations
- **Best for**: Controversial topics, exploring multiple sides, decision-making
- **UI**: Real-time debate timeline with conclusion modal

#### Consensus Mode
- **Behavior**: Agents work toward agreement through discussion and voting
- **Analysis**: Claude evaluates consensus quality and implementation recommendations
- **Best for**: Decision-making, policy discussions, team alignment
- **UI**: Consensus progress indicators with detailed analysis

#### Iterative Mode
- **Behavior**: Agents build upon and refine each other's ideas
- **Analysis**: Claude traces idea evolution and evaluates final solution
- **Best for**: Creative problem-solving, idea development, iterative improvement
- **UI**: Evolution timeline showing idea progression

#### Collaborative Mode
- **Behavior**: Agents work together on shared solutions
- **Analysis**: Claude identifies synergies and collaborative value
- **Best for**: Complex projects, team problem-solving, integrated solutions
- **UI**: Collaboration indicators with synergy analysis

### Advanced Features

#### Collapsible Panels
- **Ant Swarm Panel**: Configure agents (click arrow to collapse/expand)
- **Ant Responses Panel**: View agent responses (click arrow to collapse/expand)
- **Discussion Settings**: Configure discussion parameters (click arrow to collapse/expand)

#### Modal Conclusions
- **Space Efficient**: Conclusions appear as compact cards
- **Full Details**: Click any conclusion card to see complete analysis
- **Multiple Discussions**: Each discussion gets its own conclusion card
- **Easy Navigation**: Close modals with X button or click outside

#### Response Management
- **Remove Agents**: Click the × button next to any agent to remove it
- **Clear Conversation**: Use the "Clear Conversation" button to reset
- **Real-time Updates**: See agent status changes in real-time

## 🔧 Configuration

### Environment Variables

```bash
# Required
OPENAI_API_KEY=your-openai-api-key

# Optional
ANTHROPIC_API_KEY=your-anthropic-api-key
PORT=3000
NODE_ENV=development
```

### Agent Configuration

Each agent can be configured with:
- **Name**: Custom identifier for the agent
- **Model**: AI model to use
  - OpenAI: `gpt-4o-mini`, `gpt-4o`, `gpt-4-turbo`, etc.
  - Claude: `claude-sonnet-4-20250514`, `claude-haiku-4-20250514`
- **Temperature**: Creativity level (0-2, default: 0.7)
- **Top-p**: Response diversity (0-1, default: 1)
- **System Prompt**: Custom instructions for the agent
- **Max Tokens**: Response length limit (default: 1000)
- **Max Words**: Word count limit (default: 200)

### Discussion Settings

- **Rounds**: Number of discussion rounds (1-5, default: 3)
- **Max Tokens**: Maximum tokens per response (default: 1000)
- **Max Words**: Maximum words per response (default: 200)
- **Discussion Type**: Choose from 5 collaboration modes

## 🧪 Testing & Debugging

### API Key Testing

**Test All APIs**
```bash
python test_api_keys.py
```

**Check Available Models**
```bash
python check-models.py
```

**Interactive .env Creation**
```bash
python create-env.py
```

### Server Testing

**Test Server Functionality**
```bash
# Test server endpoints
npm test

# Debug server configuration
npm run debug

# Install and test everything
npm run install-app
```

**Debug Mode**
```bash
# Start with debug logging
npm run debug

# Or enable debug in browser
localStorage.setItem('DEBUG', 'true');
```

### Python Testing Scripts

The `test_api_keys.py` script will:
- ✅ Load API keys from `.env` file
- ✅ Test OpenAI API with a simple request
- ✅ Test Anthropic API with a simple request
- ✅ Provide detailed error messages
- ✅ Show key validation and length info
- ✅ Display available models

## 🔍 Troubleshooting

### Common Issues

#### 1. API Keys Not Loading
**Symptoms**: Modal appears asking for API keys
**Solutions**:
- Check `.env` file format (remove quotes around keys)
- Verify server is running (`npm run dev`)
- Check browser console for errors
- Run `python test_api_keys.py` to test keys
- Ensure keys are valid and have sufficient credits

#### 2. Agents Not Responding
**Symptoms**: Agents show error status or don't respond
**Solutions**:
- Verify API keys are valid and active
- Check network connectivity
- Review agent configurations (model, parameters)
- Test APIs with Python script
- Check browser console for detailed errors

#### 3. Discussion Not Starting
**Symptoms**: Nothing happens when clicking send
**Solutions**:
- Ensure at least one agent is created
- Check discussion type selection
- Verify problem text is provided
- Check if server is running
- Review browser console for errors

#### 4. Modal Not Opening
**Symptoms**: Conclusion cards don't open modals
**Solutions**:
- Check browser console for JavaScript errors
- Ensure all scripts are loaded properly
- Try refreshing the page
- Check if conclusion content is valid

#### 5. Panels Not Collapsing
**Symptoms**: Collapse/expand arrows don't work
**Solutions**:
- Check browser console for JavaScript errors
- Ensure all event listeners are properly attached
- Try refreshing the page
- Check CSS for conflicts

### Debug Mode

Enable comprehensive debug logging:
```javascript
// In browser console
localStorage.setItem('DEBUG', 'true');
```

This will show:
- API request/response details
- Agent status changes
- Discussion progress
- Error details
- Performance metrics

### Server Debugging

**Check Server Status**
```bash
# Test server endpoints
curl http://localhost:3000/api/keys

# Check server logs
npm run debug
```

**Common Server Issues**
- Port already in use: Change PORT in .env
- API key errors: Check .env file format
- CORS issues: Server should handle this automatically
- Memory issues: Restart server periodically

## 🚀 Advanced Usage

### Custom Agent Configurations

**High-Creativity Agent**
```javascript
{
  name: "Creative Thinker",
  model: "gpt-4o",
  temperature: 1.2,
  topP: 0.9,
  systemPrompt: "You are a highly creative problem solver who thinks outside the box."
}
```

**Analytical Agent**
```javascript
{
  name: "Data Analyst",
  model: "claude-sonnet-4-20250514",
  temperature: 0.3,
  topP: 0.8,
  systemPrompt: "You are a data-driven analyst who focuses on facts and evidence."
}
```

**Debate Specialist**
```javascript
{
  name: "Debate Master",
  model: "gpt-4o",
  temperature: 0.8,
  topP: 0.9,
  systemPrompt: "You are an expert debater who constructs strong arguments and counter-arguments."
}
```

### Custom Discussion Flows

**Multi-Round Debates**
- Set rounds to 5 for comprehensive debates
- Use high-temperature agents for diverse perspectives
- Enable word limits to keep responses focused

**Consensus Building**
- Use moderate-temperature agents
- Set longer rounds for thorough discussion
- Monitor consensus progress indicators

**Creative Collaboration**
- Use high-creativity agents
- Enable iterative mode for idea building
- Set generous token limits for detailed responses

## 🤝 Contributing

### Development Setup

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Make your changes**
4. **Test thoroughly**
   ```bash
   npm test
   python test_api_keys.py
   ```
5. **Submit a pull request**

### Code Style

- **JavaScript**: ES6+ modules, async/await
- **CSS**: Mobile-first responsive design
- **Python**: PEP 8 style guide
- **Comments**: Clear, descriptive comments

### Testing Requirements

- Test all new features
- Ensure mobile responsiveness
- Test API key fallbacks
- Verify error handling
- Check accessibility

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- **OpenAI** for the GPT models and API
- **Anthropic** for Claude integration
- **Express.js** for the server framework
- **The AI community** for inspiration and feedback
- **Contributors** who help improve this project

## 📞 Support

If you encounter issues or have questions:

1. **Check the troubleshooting section** above
2. **Run the test scripts** to verify your setup
3. **Check the browser console** for error details
4. **Review the server logs** for backend issues
5. **Open an issue** on GitHub with detailed information

---

**Happy collaborating with your AI swarm!** 🤖✨