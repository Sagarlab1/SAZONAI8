// Initialize Lucide Icons
lucide.createIcons();

// Navigation
const navToggle = document.getElementById('nav-toggle');
const mobilePanel = document.getElementById('mobile-panel');
const header = document.getElementById('site-header');
navToggle.addEventListener('click', () => {
    const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', !isExpanded);
    mobilePanel.style.transform = isExpanded ? 'translateX(100%)' : 'translateX(0)';
    document.querySelector('.lucide-menu').classList.toggle('hidden');
    document.querySelector('.lucide-x').classList.toggle('hidden');
});
document.querySelectorAll('a[data-nav-link]').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href');
        document.querySelector(targetId)?.scrollIntoView({ behavior: 'smooth' });
        if (mobilePanel.style.transform !== 'translateX(100%)') {
            mobilePanel.style.transform = 'translateX(100%)';
            navToggle.setAttribute('aria-expanded', 'false');
            document.querySelector('.lucide-menu').classList.remove('hidden');
            document.querySelector('.lucide-x').classList.add('hidden');
        }
    });
});

// Scroll Progress
window.addEventListener('scroll', () => {
    const scrollTop = window.pageYOffset;
    const docHeight = document.body.offsetHeight - window.innerHeight;
    const scrollPercent = (scrollTop / docHeight) * 100;
    document.getElementById('scroll-progress').style.width = `${scrollPercent}%`;
});

// Header Scroll Behavior
let lastScrollTop = 0;
window.addEventListener('scroll', () => {
    const scrollTop = window.pageYOffset;
    header.style.transform = scrollTop > lastScrollTop && scrollTop > 100 ? 'translateY(-100%)' : 'translateY(0)';
    lastScrollTop = scrollTop;
});

// Chatbot Functionality
let currentBot = '';
let currentAvatar = '';
let recognition = null;
let synthesis = window.speechSynthesis;
let conversationContext = [];
let isPremium = false;
let challengeCount = 0;
const maxFreeChallenges = 5;
let userSkills = { creatividad: 3, pensamiento: 'Medio', ia: 3, emprendimiento: 3 };
let userName = '';
let lastMessageTime = 0;

function openChatbot(bot) {
    try {
        if (challengeCount >= maxFreeChallenges && !isPremium && bot !== 'soporte') {
            addMessage('system', '¡Límite de 5 retos gratis alcanzado! Suscríbete al <a href="#premium" class="text-teal-400 hover:underline">Plan Premium</a> o contacta a <a href="#mentors" onclick="openChatbot(\'soporte\')" class="text-teal-400 hover:underline">Soporte</a>.');
            setTimeout(() => window.location.href = '#premium', 2000);
            return;
        }
        currentBot = bot;
        currentAvatar = bot;
        conversationContext = [];
        document.getElementById('chatbot-title').textContent = bot === 'soporte' ? 'Soporte al Cliente 24/7' : `Mentor IA: ${bot.charAt(0).toUpperCase() + bot.slice(1)}`;
        document.getElementById('chatbot-avatar').src = `https://api.dicebear.com/9.x/bottts/svg?seed=${bot}`;
        document.getElementById('chatbot-modal').classList.remove('hidden');
        document.getElementById('avatar-selector').classList.toggle('hidden', !isPremium || bot === 'soporte');
        document.getElementById('chat-input').focus();
        initVoice();
        addMessage('bot', getWelcomeMessage(bot));
        if (bot !== 'soporte') challengeCount++;
    } catch (error) {
        console.error('Error opening chatbot:', error);
        addMessage('system', 'Error al abrir el chatbot. Verifica tu conexión o contacta a <a href="#contact" class="text-teal-400 hover:underline">soporte</a>.');
    }
}

function changeAvatar() {
    try {
        const selector = document.getElementById('avatar-selector');
        currentAvatar = selector.value || currentBot;
        document.getElementById('chatbot-avatar').src = `https://api.dicebear.com/9.x/personas/svg?seed=${currentAvatar}`;
        document.getElementById('chatbot-title').textContent = `Súper Mentor: ${currentAvatar.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}`;
        addMessage('bot', getAvatarWelcomeMessage(currentAvatar));
    } catch (error) {
        console.error('Error changing avatar:', error);
        addMessage('system', 'Error al cambiar el mentor. Intenta de nuevo o contacta a soporte.');
    }
}

function closeChatbot() {
    document.getElementById('chatbot-modal').classList.add('hidden');
    document.getElementById('chatbot-messages').innerHTML = '';
    conversationContext = [];
    if (recognition) recognition.stop();
}

function initVoice() {
    const audioBtn = document.getElementById('audio-btn');
    try {
        if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            recognition = new SpeechRecognition();
            recognition.lang = 'es-ES';
            recognition.continuous = false;
            recognition.interimResults = false;
            audioBtn.addEventListener('click', () => {
                if (audioBtn.textContent === '🎤') {
                    try {
                        recognition.start();
                        audioBtn.textContent = 'Escuchando...';
                        audioBtn.disabled = true;
                    } catch (error) {
                        console.error('Speech recognition start error:', error);
                        addMessage('bot', 'No pude iniciar el reconocimiento de voz. Intenta escribir tu consulta.');
                        audioBtn.textContent = '🎤';
                        audioBtn.disabled = false;
                    }
                }
            });
            recognition.onresult = (event) => {
                try {
                    const transcript = event.results[0][0].transcript;
                    document.getElementById('chat-input').value = transcript;
                    sendMessage();
                } catch (error) {
                    console.error('Speech recognition result error:', error);
                    addMessage('bot', 'Error al procesar tu voz. Por favor, escribe tu consulta.');
                }
            };
            recognition.onend = () => {
                audioBtn.textContent = '🎤';
                audioBtn.disabled = false;
            };
            recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                audioBtn.textContent = '🎤';
                audioBtn.disabled = false;
                addMessage('bot', 'No te entendí bien. ¿Puedes escribir tu consulta o intentarlo de nuevo?');
            };
        } else {
            audioBtn.textContent = 'Voz no soportada';
            audioBtn.disabled = true;
            addMessage('system', 'El reconocimiento de voz no está soportado en este navegador. Usa el teclado para chatear.');
        }
    } catch (error) {
        console.error('Voice initialization error:', error);
        addMessage('system', 'Error al inicializar la voz. Por favor, escribe tu consulta.');
    }
}

function addMessage(sender, text) {
    try {
        const messages = document.getElementById('chatbot-messages');
        const alignment = sender === 'user' ? 'text-right' : 'text-left';
        const bgColor = sender === 'user' ? 'bg-teal-500' : sender === 'system' ? 'bg-red-500' : 'bg-gray-700';
        const avatar = sender === 'bot' ? `<img src="https://api.dicebear.com/9.x/${currentAvatar.includes('-') ? 'personas' : 'bottts'}/svg?seed=${currentAvatar}" alt="Avatar ${currentAvatar}" class="w-6 h-6 rounded-full mr-2 inline-block">` : '';
        messages.innerHTML += `
            <div class="${alignment} mb-3 flex items-start">
                ${avatar}
                <span class="chat-message inline-block ${bgColor} px-3 py-2 rounded-lg">${text}</span>
            </div>
        `;
        messages.scrollTop = messages.scrollHeight;
        if (sender === 'bot' && synthesis) {
            try {
                const utterance = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, '')); // Remove HTML tags
                utterance.lang = 'es-ES';
                utterance.rate = 0.9;
                synthesis.speak(utterance);
            } catch (error) {
                console.error('Speech synthesis error:', error);
            }
        }
        if (sender === 'user' || sender === 'bot') {
            conversationContext.push({ role: sender, content: text });
        }
    } catch (error) {
        console.error('Error adding message:', error);
        addMessage('system', 'Error al mostrar el mensaje. Por favor, intenta de nuevo.');
    }
}

function getWelcomeMessage(bot) {
    const greetings = [
        `¡Hola${userName ? ' ' + userName : ''}! Estoy aquí para ayudarte con ${bot === 'soporte' ? 'cualquier duda sobre Sazonai' : bot.charAt(0).toUpperCase() + bot.slice(1)}. ¿En qué puedo ayudarte hoy?`,
        `¡Qué tal${userName ? ' ' + userName : ''}! Soy tu ${bot === 'soporte' ? 'asistente de soporte' : 'mentor en ' + bot.charAt(0).toUpperCase() + bot.slice(1)}. ¿Qué tienes en mente?`,
        `¡Hey${userName ? ' ' + userName : ''}! Listo para guiarte en ${bot === 'soporte' ? 'Sazonai' : bot.charAt(0).toUpperCase() + bot.slice(1)}. ¿Por dónde empezamos?`
    ];
    const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
    switch (bot) {
        case 'creatividad':
            return `${randomGreeting} Por ejemplo, ¿qué tal diseñar una solución creativa para reducir el desperdicio de alimentos? ¿O tienes otra idea?`;
        case 'pensamiento':
            return `${randomGreeting} ¿Qué dilema te gustaría explorar? Por ejemplo, ¿cómo afecta la IA a la privacidad en LatAm?`;
        case 'ia-generativa':
            return `${randomGreeting} ¿Quieres crear contenido con IA, como un video educativo, o aprender sobre modelos como ChatGPT?`;
        case 'emprendimiento':
            return `${randomGreeting} ¿Tienes una idea de negocio o quieres simular un pitch para una startup sostenible?`;
        case 'soporte':
            return `${randomGreeting} Puedo ayudarte con suscripciones, problemas técnicos o dudas sobre la plataforma. ¿Cuál es tu consulta?`;
        default:
            return `${randomGreeting} ¿En qué área quieres enfocarte hoy?`;
    }
}

function getAvatarWelcomeMessage(avatar) {
    const greetings = [
        `¡Hola${userName ? ' ' + userName : ''}! Soy ${avatar.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}, tu Súper Mentor.`,
        `¡Hey${userName ? ' ' + userName : ''}! Aquí ${avatar.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}, listo para llevar tu aprendizaje al siguiente nivel.`,
        `¡Qué tal${userName ? ' ' + userName : ''}! Soy ${avatar.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}, tu guía educativa.`
    ];
    const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
    switch (avatar) {
        case 'luz-vargas':
            return `${randomGreeting} Puedo ayudarte a prototipar una campaña creativa o explorar analogías de la naturaleza. ¿Qué idea quieres darle vida?`;
        case 'mateo-ortiz':
            return `${randomGreeting} Estoy aquí para analizar dilemas éticos con un enfoque socrático. ¿Qué tema quieres desentrañar?`;
        case 'sofia-mendez':
            return `${randomGreeting} Puedo guiarte en IA generativa, desde optimizar código hasta crear contenido. ¿Qué proyecto te emociona?`;
        case 'juan-alvarado':
            return `${randomGreeting} Vamos a construir una startup con simulaciones predictivas. ¿Cuál es tu visión emprendedora?`;
        case 'clara-ibarra':
            return `${randomGreeting} Soy multidisciplinaria: puedo simular proyectos, analizar dilemas o diseñar soluciones. ¿Por dónde empezamos?`;
        default:
            return getWelcomeMessage(currentBot);
    }
}

function getRandomResponse(responses) {
    return responses[Math.floor(Math.random() * responses.length)];
}

function analyzeEmotion(input) {
    const positiveWords = ['genial', 'emocionante', 'increíble', 'feliz', 'motivado'];
    const negativeWords = ['difícil', 'frustrado', 'confuso', 'preocupado', 'problema'];
    let tone = 'neutral';
    if (positiveWords.some(word => input.toLowerCase().includes(word))) tone = 'positive';
    if (negativeWords.some(word => input.toLowerCase().includes(word))) tone = 'negative';
    return tone;
}

async function sendMessage() {
    const input = document.getElementById('chat-input');
    if (!input.value.trim()) {
        addMessage('system', 'Por favor, escribe un mensaje.');
        return;
    }
    const now = Date.now();
    if (now - lastMessageTime < 500) {
        addMessage('system', 'Espera un momento antes de enviar otro mensaje.');
        return;
    }
    lastMessageTime = now;
    addMessage('user', input.value);
    input.disabled = true;
    addMessage('system', '<span id="loading">Cargando...</span>');
    try {
        let response = '';
        const userInput = input.value.toLowerCase();
        const isPremiumResponse = currentAvatar.includes('-') && isPremium;
        const lastUserMessages = conversationContext.filter(msg => msg.role === 'user').slice(-2).map(msg => msg.content.toLowerCase());
        const tone = analyzeEmotion(input.value);
        const context = lastUserMessages.join(' ');

        // Extract user name if provided
        if (userInput.includes('mi nombre es') || userInput.includes('soy')) {
            const nameMatch = userInput.match(/(mi nombre es|soy)\s+([a-zA-ZáéíóúÁÉÍÓÚñÑ]+)/);
            if (nameMatch) userName = nameMatch[2];
        }

        // Customer Support Responses
        if (currentBot === 'soporte') {
            if (userInput.includes('suscripción') || userInput.includes('premium') || userInput.includes('costo')) {
                response = getRandomResponse([
                    `El Plan Premium cuesta $99 USD/mes e incluye Súper Mentores, simulaciones avanzadas y micro-credenciales blockchain. ¿Quieres suscribirte? Visita <a href="#premium" class="text-teal-400 hover:underline">nuestro plan</a>. ¿Algo más?`,
                    `Nuestro Premium es $99/mes con acceso a todos los retos y módulos exclusivos. ¿Te ayudo con el proceso de suscripción o tienes otra duda?`
                ]);
            } else if (userInput.includes('problema') || userInput.includes('error') || userInput.includes('no funciona')) {
                response = getRandomResponse([
                    `Lamento que tengas un problema. ¿Puedes describir qué no funciona? Por ejemplo, ¿es un error en el chat o al acceder a un reto? Esto me ayudará a guiarte.`,
                    `¡Vamos a solucionar eso! Cuéntame más sobre el error (pantalla, mensaje, etc.), y lo resolveremos paso a paso.`
                ]);
            } else if (userInput.includes('contacto') || userInput.includes('ayuda')) {
                response = getRandomResponse([
                    `Estoy aquí 24/7 para ayudarte. También puedes enviar un mensaje en nuestra <a href="#contact" class="text-teal-400 hover:underline">sección de contacto</a>. ¿Cuál es tu duda?`,
                    `Para soporte adicional, usa el formulario en <a href="#contact" class="text-teal-400 hover:underline">Contacto</a> o describe tu consulta aquí. ¿En qué te ayudo?`
                ]);
            } else if (userInput.includes('curso') || userInput.includes('módulo') || userInput.includes('acceso')) {
                response = getRandomResponse([
                    `¿Tienes dudas sobre un curso? Los primeros 5 retos son gratis, y con Premium accedes a todos los módulos, como blockchain y robótica. ¿Cuál curso te interesa?`,
                    `Puedo ayudarte a navegar los módulos. ¿Buscas información sobre un curso específico o ayuda para acceder? Cuéntame más.`
                ]);
            } else {
                response = getRandomResponse([
                    `No estoy seguro de entender tu consulta. ¿Es sobre la plataforma, suscripción, un curso o algo técnico? Cuéntame más y te ayudaré.`,
                    `¡Quiero ayudarte! Por favor, detalla tu duda (suscripción, retos, acceso a cursos, etc.) y la resolveremos juntos.`
                ]);
            }
        } else {
            // Mentor Responses
            if (userInput.includes('chatgpt') || userInput.includes('chat gpt')) {
                const responses = {
                    'creatividad': [
                        `¡ChatGPT es una herramienta potente de OpenAI! ¿Qué tal usarla para crear una campaña educativa en LatAm? ¿Qué proyecto te inspira?`,
                        `ChatGPT genera texto increíble. ¿Quieres diseñar una historia interactiva para educación? Cuéntame, ¿qué idea tienes?`
                    ],
                    'pensamiento': [
                        `ChatGPT (OpenAI) plantea dilemas éticos, como sesgos en datos. ¿Crees que su uso en educación es justo? Vamos a analizarlo, ¿qué opinas?`,
                        `ChatGPT es útil, pero ¿afecta la privacidad? Exploremos un caso ético en LatAm. ¿Qué piensas tú?`
                    ],
                    'ia-generativa': [
                        `ChatGPT usa transformers para generar texto. ¿Quieres aprender su arquitectura o crear un prompt para un proyecto educativo?`,
                        `¡Buen tema! ChatGPT es un modelo GPT. ¿Te interesa un ejemplo de código o un caso de uso en educación?`
                    ],
                    'emprendimiento': [
                        `ChatGPT puede automatizar planes de negocio. ¿Quieres simular un pitch para una startup educativa en LatAm?`,
                        `ChatGPT es genial para emprendedores. ¿Qué tal una estrategia de marketing con IA para tu idea? ¿Cuál es?`
                    ],
                    'luz-vargas': [
                        `Soy Luz Vargas. ChatGPT puede inspirar campañas creativas. ¿Qué tal una app educativa con AR? ¿Qué quieres explorar?`,
                        `¡Hola! Soy Luz Vargas. Con ChatGPT, podemos crear historias educativas. ¿Quieres prototipar algo?`
                    ],
                    'mateo-ortiz': [
                        `Soy Mateo Ortiz. ChatGPT plantea dilemas éticos (Stanford, 2024). ¿Qué opinas de su uso en educación? Vamos a desglosarlo.`,
                        `Soy Mateo Ortiz. ¿Crees que ChatGPT amplifica sesgos? Analicemos un caso socrático. ¿Qué piensas?`
                    ],
                    'sofia-mendez': [
                        `Soy Sofía Méndez. ChatGPT es un modelo GPT. ¿Quieres simular un prompt o analizar código?`,
                        `¡Hola! Soy Sofía Méndez. Con ChatGPT, podemos crear contenido educativo. ¿Qué proyecto te emociona?`
                    ],
                    'juan-alvarado': [
                        `Soy Juan Alvarado. ChatGPT puede optimizar startups. ¿Quieres simular un plan de negocio educativo?`,
                        `¡Hola! Soy Juan Alvarado. Vamos a usar ChatGPT para un pitch de startup. ¿Cuál es tu visión?`
                    ],
                    'clara-ibarra': [
                        `Soy Clara Ibarra. ChatGPT es versátil. ¿Quieres simular un proyecto, analizar ética o diseñar un negocio?`,
                        `¡Hola! Soy Clara Ibarra. Con ChatGPT, podemos innovar en educación. ¿Qué enfoque prefieres?`
                    ]
                };
                response = getRandomResponse(responses[currentAvatar || currentBot] || [`ChatGPT es una IA de OpenAI. ¿Quieres explorarlo desde creatividad, pensamiento crítico, IA generativa o emprendimiento?`]);
            } else if (userInput.includes('calentamiento global') || userInput.includes('cambio climático')) {
                const responses = {
                    'creatividad': [
                        `¡El cambio climático es un gran reto! ¿Qué tal una app gamificada para reforestación? Imagina algo inspirado en la naturaleza. ¿Qué idea tienes?`,
                        `El calentamiento global necesita creatividad. ¿Qué tal una campaña AR para concienciar? ¿O prefieres otra idea?`
                    ],
                    'pensamiento': [
                        `El calentamiento global (IPCC 2023) afecta a LatAm. ¿Crees que el desarrollo económico debe priorizarse? Analicemos, ¿qué opinas?`,
                        `El cambio climático plantea dilemas. ¿Cómo balancear industria y sostenibilidad? ¿Quieres un caso específico?`
                    ],
                    'ia-generativa': [
                        `Con IA generativa, podemos crear visualizaciones climáticas. ¿Quieres simular un video educativo o analizar datos?`,
                        `El calentamiento global se aborda con IA. ¿Qué tal un informe climático interactivo? ¿Qué proyecto te interesa?`
                    ],
                    'emprendimiento': [
                        `El cambio climático abre oportunidades, como startups de energía solar (15% ROI, LatAm 2024). ¿Quieres simular un negocio sostenible?`,
                        `¡Emprende contra el cambio climático! ¿Qué tal una startup de reciclaje? ¿Cuál es tu idea?`
                    ],
                    'luz-vargas': [
                        `Soy Luz Vargas. Podemos crear una campaña AR contra el cambio climático (FAO 2024). ¿O prefieres una analogía natural? ¿Qué quieres?`,
                        `¡Hola! Soy Luz Vargas. El calentamiento global necesita creatividad. ¿Qué tal una app para reducir emisiones? ¿Qué idea tienes?`
                    ],
                    'mateo-ortiz': [
                        `Soy Mateo Ortiz. El cambio climático tiene dilemas éticos (INPE 2024). ¿Son suficientes las políticas actuales? Analicemos socráticamente.`,
                        `Soy Mateo Ortiz. ¿Qué tal explorar el impacto de la ganadería en LatAm? ¿Qué opinas tú?`
                    ],
                    'sofia-mendez': [
                        `Soy Sofía Méndez. Puedo generar visualizaciones climáticas con IA. ¿Quieres simular un video o analizar datos?`,
                        `¡Hola! Soy Sofía Méndez. Con IA, creamos campañas climáticas. ¿Qué proyecto te interesa?`
                    ],
                    'juan-alvarado': [
                        `Soy Juan Alvarado. El cambio climático es una oportunidad para startups sostenibles. ¿Quieres diseñar un plan de negocio?`,
                        `¡Hola! Soy Juan Alvarado. Simulemos una startup de economía circular. ¿Cuál es tu visión?`
                    ],
                    'clara-ibarra': [
                        `Soy Clara Ibarra. Para el cambio climático, puedo simular campañas o analizar dilemas. ¿Qué enfoque prefieres?`,
                        `¡Hola! Soy Clara Ibarra. El cambio climático es crítico. ¿Quieres crear contenido o diseñar una solución?`
                    ]
                };
                response = getRandomResponse(responses[currentAvatar || currentBot] || [`El cambio climático es clave. ¿Quieres abordarlo desde creatividad, pensamiento crítico, IA generativa o emprendimiento?`]);
            } else if (userInput.includes('computación cuántica')) {
                const responses = {
                    'ia-generativa': [
                        `¡La computación cuántica es fascinante! Usa qubits en múltiples estados. ¿Quieres una explicación simple o analizar un paper técnico?`,
                        `La computación cuántica potenciará la IA. ¿Te interesa simular un algoritmo cuántico o un caso práctico?`
                    ],
                    'sofia-mendez': [
                        `Soy Sofía Méndez. La computación cuántica usa superposición. ¿Quieres simular un algoritmo o explorar su impacto en IA?`,
                        `¡Hola! Soy Sofía Méndez. ¿Te interesa un ejemplo de código cuántico o un caso en educación?`
                    ]
                };
                response = getRandomResponse(responses[currentAvatar || currentBot] || [`La computación cuántica es compleja. ¿Quieres explorarla desde IA generativa?`]);
            } else if (userInput.includes('código') || userInput.includes('programar')) {
                const responses = {
                    'ia-generativa': [
                        `¡Programar es genial! Comparte un código para analizarlo o te ayudo con un proyecto, como un chatbot educativo. ¿Qué quieres?`,
                        `Con IA, programar es más fácil. ¿Quieres optimizar un código o aprender una técnica, como list comprehensions?`
                    ],
                    'sofia-mendez': [
                        `Soy Sofía Méndez. ¡Me encanta programar! Puedo depurar código o crear un proyecto nuevo. ¿Qué quieres probar?`,
                        `¡Hola! Soy Sofía Méndez. Comparte un código para optimizarlo o empecemos un proyecto desde cero. ¿Qué te emociona?`
                    ]
                };
                response = getRandomResponse(responses[currentAvatar || currentBot] || [`Programar es clave en IA. ¿Quieres analizar código desde IA generativa?`]);
            } else if (userInput.includes('desperdicio de alimentos')) {
                const responses = {
                    'creatividad': [
                        `¡Reducir desperdicio de alimentos es un gran reto! ¿Qué tal una app que conecte restaurantes con ONGs? ¿O tienes otra idea?`,
                        `El desperdicio de alimentos necesita creatividad. ¿Qué tal una campaña gamificada para donar excedentes? ¿Qué se te ocurre?`
                    ],
                    'luz-vargas': [
                        `Soy Luz Vargas. Podemos prototipar una app para desperdicio de alimentos, inspirada en ecosistemas naturales. ¿Qué quieres crear?`,
                        `¡Hola! Soy Luz Vargas. ¿Qué tal una solución AR para reducir desperdicio? ¿Qué idea tienes?`
                    ]
                };
                response = getRandomResponse(responses[currentAvatar || currentBot] || [`Reducir desperdicio de alimentos es clave. ¿Quieres abordarlo desde creatividad?`]);
            } else if (userInput.includes('blockchain')) {
                const responses = {
                    'ia-generativa': [
                        `¡Blockchain es increíble! Es ideal para micro-credenciales seguras. ¿Quieres aprender cómo funciona o simular un caso educativo?`,
                        `Blockchain transforma la educación con certificados verificables. ¿Te interesa un contrato inteligente?`
                    ],
                    'emprendimiento': [
                        `Blockchain es perfecto para startups educativas (20% crecimiento, 2024). ¿Quieres simular un modelo de negocio?`,
                        `¡Genial! ¿Qué tal una startup de credenciales blockchain? ¿Cuál es tu idea?`
                    ],
                    'sofia-mendez': [
                        `Soy Sofía Méndez. Blockchain asegura micro-credenciales. ¿Quieres simular un contrato inteligente o analizar su impacto?`,
                        `¡Hola! Soy Sofía Méndez. Con blockchain, creamos sistemas educativos transparentes. ¿Qué proyecto quieres explorar?`
                    ],
                    'juan-alvarado': [
                        `Soy Juan Alvarado. Blockchain es ideal para startups educativas. ¿Quieres diseñar un modelo de negocio basado en micro-credenciales?`,
                        `¡Hola! Soy Juan Alvarado. Simulemos una startup con blockchain para educación. ¿Cuál es tu idea?`
                    ],
                    'clara-ibarra': [
                        `Soy Clara Ibarra. Blockchain puede transformar la educación. ¿Quieres simular un contrato inteligente o analizar su impacto?`,
                        `¡Hola! Soy Clara Ibarra. Con blockchain, creamos credenciales verificables. ¿Qué proyecto te interesa?`
                    ]
                };
                response = getRandomResponse(responses[currentAvatar || currentBot] || [`Blockchain es clave para la educación. ¿Quieres explorarlo desde IA generativa o emprendimiento?`]);
            } else {
                // Default Mentor Responses
                const responses = {
                    'creatividad': [
                        `¡Vamos a ser creativos! ¿Qué tal diseñar una solución para un problema social en LatAm? Dime, ¿qué idea tienes?`,
                        `La creatividad es clave. ¿Quieres explorar una campaña educativa o un proyecto artístico con IA?`
                    ],
                    'pensamiento': [
                        `Analicemos tu idea críticamente. ¿Qué tema te gustaría explorar? Por ejemplo, ¿la ética de la IA en educación?`,
                        `El pensamiento crítico es esencial. ¿Qué dilema quieres discutir? Puedo guiarte con un enfoque socrático.`
                    ],
                    'ia-generativa': [
                        `Con IA generativa, las posibilidades son infinitas. ¿Quieres crear un video, una historia o analizar código?`,
                        `¡IA generativa al poder! ¿Qué tal un proyecto educativo con texto, imágenes o audio? ¿Qué tienes en mente?`
                    ],
                    'emprendimiento': [
                        `¡Emprendamos! ¿Tienes una idea de startup o quieres simular un pitch para una solución educativa?`,
                        `El emprendimiento es acción. ¿Qué tal diseñar un plan de negocio para una app educativa? ¿Cuál es tu visión?`
                    ],
                    'luz-vargas': [
                        `Soy Luz Vargas. Vamos a darle vida a tus ideas creativas. ¿Qué tal una campaña inspirada en la naturaleza? ¿Qué quieres crear?`,
                        `¡Hola! Soy Luz Vargas. ¿Qué proyecto creativo quieres prototipar? Puedo ayudarte con AR o diseño.`
                    ],
                    'mateo-ortiz': [
                        `Soy Mateo Ortiz. Vamos a analizar un tema con pensamiento crítico. ¿Qué dilema ético quieres explorar?`,
                        `¡Hola! Soy Mateo Ortiz. Propón un tema, como la privacidad en IA, y lo desglosaremos socráticamente.`
                    ],
                    'sofia-mendez': [
                        `Soy Sofía Méndez. Con IA generativa, podemos crear contenido increíble. ¿Qué proyecto quieres empezar?`,
                        `¡Hola! Soy Sofía Méndez. ¿Quieres programar, crear un video educativo o explorar IA? ¿Qué te emociona?`
                    ],
                    'juan-alvarado': [
                        `Soy Juan Alvarado. Vamos a construir una startup. ¿Qué idea de negocio tienes para educación?`,
                        `¡Hola! Soy Juan Alvarado. Simulemos un pitch para una startup sostenible. ¿Cuál es tu visión?`
                    ],
                    'clara-ibarra': [
                        `Soy Clara Ibarra. Puedo ayudarte con creatividad, análisis crítico o emprendimiento. ¿Qué enfoque prefieres?`,
                        `¡Hola! Soy Clara Ibarra. ¿Quieres simular un proyecto, analizar un dilema o diseñar una solución?`
                    ]
                };
                response = getRandomResponse(responses[currentAvatar || currentBot] || [`No entendí bien tu consulta. ¿Quieres explorar algo relacionado