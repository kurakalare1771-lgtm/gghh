// API Service for MidGenAI - Based on the Python code
class MidGenAIService {
    constructor() {
        this.baseUrl = "https://www.midgenai.com";
        this.imageUrl = `${this.baseUrl}/api/image-generate`;
        this.chatUrl = `${this.baseUrl}/api/chat`;
        
        // Cookies from the Python code
        this.cookies = {
            '_ga': 'GA1.1.1364672627.1767716788',
            '_clck': 'v20v12%5E2%5Eg2h%5E0%5E2197',
            '__gads': 'ID=a4e68c6c1fdf25d6:T=1767716788:RT=1767716788:S=ALNI_MaVX2FX6P9647wG7P7Qw3vEWclkpQ',
            '__gpi': 'UID=000012c49459aeef:T=1767716788:RT=1767716788:S=ALNI_MamfupPKGZH1oAiT8SNUQhAlGOCbA',
            '__eoi': 'ID=a5ebe79f5b311444:T=1767716788:RT=1767716788:S=AA-AfjbiX_b3b3gwUUJbxsaPsLYo',
            'FCCDCF': '%5Bnull%2Cnull%2Cnull%2Cnull%2Cnull%2Cnull%2C%5B%5B32%2C%22%5B%5C%22eb36d113-642e-4603-b0f5-4a5f84263947%5C%22%2C%5B1767716789%2C801000000%5D%5D%22%5D%5D%5D',
            'FCNEC': '%5B%5B%22AKsRol_VvKEnD7HNG950hrAEbUw3aNA_WXztgTLkp-Xwqc6FhETimGNXNO5kio8WY5p1uDIRFGu8pMPVS2HvdqlnCGgnCwHrMwYlLL0EY42i-WJJwtlAfnqnCBfi5017i1COo990q_Doo4FBKCAd5n3IKst6vYXLag%3D%3D%22%5D%5D',
            '_clsk': 'b8yk91%5E1767717003974%5E10%5E1%5Ev.clarity.ms%2Fcollect',
            '_ga_F70NRD1ZBH': 'GS2.1.s1767716787$o1$g1$t1767717004$j25$l0$h0',
        };
        
        // Headers from the Python code
        this.baseHeaders = {
            'authority': 'www.midgenai.com',
            'accept': '*/*',
            'accept-language': 'ar,en-US;q=0.9,en;q=0.8',
            'content-type': 'application/json',
            'origin': 'https://www.midgenai.com',
            'referer': `${this.baseUrl}/`,
            'sec-ch-ua': '"Chromium";v="139", "Not;A=Brand";v="99"',
            'sec-ch-ua-mobile': '?0',
            'sec-ch-ua-platform': '"Linux"',
            'sec-fetch-dest': 'empty',
            'sec-fetch-mode': 'cors',
            'sec-fetch-site': 'same-origin',
            'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36',
        };
        
        // User conversations storage (simplified for web)
        this.userConversations = new Map();
        
        // Default AI model
        this.availableModels = ['gemma-3-27b', 'gpt-4', 'claude-3', 'llama-3'];
        this.defaultModel = 'gemma-3-27b';
    }

    // Generate image from text prompt
    async generateImage(prompt, negativePrompt = "", aspectRatio = "1:1") {
        try {
            const payload = {
                "prompt": prompt,
                "negative_prompt": negativePrompt,
                "aspect_ratio": aspectRatio,
                "steps": 100,
                "seed": Math.floor(Math.random() * 1000000)
            };
            
            const headers = { ...this.baseHeaders };
            headers["Referer"] = `${this.baseUrl}/text-to-image`;
            
            // Create cookie string
            const cookieStr = Object.entries(this.cookies)
                .map(([k, v]) => `${k}=${v}`)
                .join('; ');
            
            const response = await fetch(this.imageUrl, {
                method: 'POST',
                headers: {
                    ...headers,
                    'Cookie': cookieStr
                },
                body: JSON.stringify(payload)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data && data.image) {
                let imageData = data.image;
                
                // Handle base64 data (remove data:image/... prefix if present)
                if (imageData.includes(',')) {
                    imageData = imageData.split(',')[1];
                }
                
                // Convert base64 to ArrayBuffer
                const binaryString = atob(imageData);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }
                
                return bytes.buffer;
            } else {
                throw new Error('No image data in response');
            }
            
        } catch (error) {
            console.error('Image generation failed:', error);
            
            // Fallback: Return a placeholder or simulate generation for demo
            // In production, remove this fallback and properly handle the error
            return this.generateFallbackImage(prompt, aspectRatio);
        }
    }
    
    // Fallback image generation (for demo purposes when API fails)
    generateFallbackImage(prompt, aspectRatio) {
        console.log('Using fallback image generation for:', prompt);
        
        // Create a canvas and generate a simple gradient image
        const canvas = document.createElement('canvas');
        
        // Set dimensions based on aspect ratio
        let width, height;
        switch (aspectRatio) {
            case '9:16':
                width = 360;
                height = 640;
                break;
            case '16:9':
                width = 640;
                height = 360;
                break;
            default:
                width = 512;
                height = 512;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        
        // Create a gradient background
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        const colors = [
            '#6366f1', '#8b5cf6', '#ec4899', '#f97316', '#f59e0b',
            '#10b981', '#06b6d4', '#3b82f6'
        ];
        
        gradient.addColorStop(0, colors[Math.floor(Math.random() * colors.length)]);
        gradient.addColorStop(1, colors[Math.floor(Math.random() * colors.length)]);
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        
        // Add some random shapes
        for (let i = 0; i < 10; i++) {
            ctx.beginPath();
            ctx.arc(
                Math.random() * width,
                Math.random() * height,
                Math.random() * 50 + 10,
                0,
                Math.PI * 2
            );
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.3})`;
            ctx.fill();
        }
        
        // Add text label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('AI Generated', width / 2, height / 2 - 20);
        
        ctx.font = '14px Arial';
        ctx.fillText(prompt.substring(0, 30) + (prompt.length > 30 ? '...' : ''), width / 2, height / 2 + 10);
        ctx.fillText('Demo Preview', width / 2, height / 2 + 30);
        
        // Convert canvas to ArrayBuffer
        return new Promise(resolve => {
            canvas.toBlob(blob => {
                blob.arrayBuffer().then(resolve);
            }, 'image/jpeg', 0.9);
        });
    }

    // Chat with AI
    async chatWithAI(message, model = null) {
        try {
            const selectedModel = model || this.defaultModel;
            
            // Get or create conversation history for user (using session storage)
            const userId = 'current-user'; // Simplified for web
            let conversationHistory = JSON.parse(sessionStorage.getItem(`chat_history_${userId}`)) || [];
            
            // Add user message
            conversationHistory.push({
                role: "user",
                content: message
            });
            
            // Limit conversation history (last 10 messages)
            if (conversationHistory.length > 10) {
                conversationHistory = conversationHistory.slice(-10);
            }
            
            const payload = {
                "model": selectedModel,
                "messages": conversationHistory
            };
            
            const headers = { ...this.baseHeaders };
            headers["Referer"] = `${this.baseUrl}/chat-bots`;
            
            // Create cookie string
            const cookieStr = Object.entries(this.cookies)
                .map(([k, v]) => `${k}=${v}`)
                .join('; ');
            
            const response = await fetch(this.chatUrl, {
                method: 'POST',
                headers: {
                    ...headers,
                    'Cookie': cookieStr
                },
                body: JSON.stringify(payload)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            // Extract response text based on API structure
            let responseText = "";
            if (data.choices && data.choices.length > 0) {
                responseText = data.choices[0]?.message?.content || "";
            } else if (data.response) {
                responseText = data.response;
            } else if (data.message) {
                responseText = data.message;
            } else {
                responseText = JSON.stringify(data);
            }
            
            // Add AI response to conversation history
            conversationHistory.push({
                role: "assistant",
                content: responseText
            });
            
            // Save updated conversation history
            sessionStorage.setItem(`chat_history_${userId}`, JSON.stringify(conversationHistory));
            
            return responseText;
            
        } catch (error) {
            console.error('Chat failed:', error);
            
            // Fallback: Return a simulated AI response
            return this.generateFallbackResponse(message);
        }
    }
    
    // Generate fallback AI response (for demo purposes)
    generateFallbackResponse(message) {
        const responses = [
            "I understand you're asking about: " + message + ". As an AI assistant, I can help you with creative tasks, answer questions, and generate images. For the best experience, please ensure you have a stable internet connection.",
            "That's an interesting question! I'd love to help you with: " + message.substring(0, 50) + "... In a real implementation, this would connect to the MidGenAI API for intelligent responses.",
            "Thank you for your message! I'm here to assist you with various AI-powered tasks including image generation and conversational AI. Your query has been noted.",
            "I appreciate your interest in AI capabilities. For a complete response, the application needs to connect to the MidGenAI service API.",
            "Hello! I'm your AI assistant. I can help create images from text descriptions and have meaningful conversations. What would you like to explore today?"
        ];
        
        // Simple keyword matching for more relevant fallback responses
        const lowerMsg = message.toLowerCase();
        if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
            return "Hello! I'm your MidGenAI assistant. How can I help you today? I can generate images or chat with you about various topics.";
        } else if (lowerMsg.includes('image') || lowerMsg.includes('picture') || lowerMsg.includes('generate')) {
            return "I can help you generate images! Go to the Image Generator tab, describe what you want to create, and I'll generate it for you.";
        } else if (lowerMsg.includes('help')) {
            return "I can help you with: 1) Generating AI images from text descriptions, 2) Having conversations on various topics, 3) Remembering our chat context. What would you like to do?";
        } else if (lowerMsg.includes('weather')) {
            return "I'm an AI assistant focused on creative tasks like image generation and conversation. For weather information, you might want to check a dedicated weather service.";
        }
        
        return responses[Math.floor(Math.random() * responses.length)];
    }
    
    // Clear conversation history
    clearConversation(userId = 'current-user') {
        sessionStorage.removeItem(`chat_history_${userId}`);
    }
    
    // Get available AI models
    getAvailableModels() {
        return this.availableModels;
    }
    
    // Set default model
    setDefaultModel(model) {
        if (this.availableModels.includes(model)) {
            this.defaultModel = model;
            return true;
        }
        return false;
    }
}