/**
 * Sistema de Áudio com Web Audio API
 * Suporte a BGM, SFX e mixagem
 */
export default class AudioSystem {
    constructor() {
        this.audioContext = null;
        this.masterGain = null;
        this.bgmGain = null;
        this.sfxGain = null;
        this.ambientGain = null;
        
        this.currentBGM = null;
        this.bgmSource = null;
        this.sfxPool = new Map();
        this.ambientSources = new Map();
        
        this.volume = {
            master: 0.8,
            bgm: 0.7,
            sfx: 0.8,
            ambient: 0.5
        };
        
        this.muted = false;
        this.initialized = false;
        
        this.init();
    }
    
    async init() {
        try {
            // Criar contexto de áudio
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContext();
            
            // Criar nodes de ganho
            this.masterGain = this.audioContext.createGain();
            this.bgmGain = this.audioContext.createGain();
            this.sfxGain = this.audioContext.createGain();
            this.ambientGain = this.audioContext.createGain();
            
            // Conectar nodes
            this.bgmGain.connect(this.masterGain);
            this.sfxGain.connect(this.masterGain);
            this.ambientGain.connect(this.masterGain);
            this.masterGain.connect(this.audioContext.destination);
            
            // Aplicar volumes iniciais
            this.updateVolumes();
            
            // Carregar SFX padrão
            await this.loadDefaultSFX();
            
            this.initialized = true;
            console.log('✅ Sistema de áudio inicializado');
            
        } catch (error) {
            console.error('❌ Erro ao inicializar áudio:', error);
            this.initialized = false;
        }
    }
    
    async loadDefaultSFX() {
        const sfxList = [
            { name: 'click', url: './src/assets/audio/sfx/click.wav' },
            { name: 'step', url: './src/assets/audio/sfx/step.wav' },
            { name: 'attack', url: './src/assets/audio/sfx/attack.wav' },
            { name: 'damage', url: './src/assets/audio/sfx/damage.wav' },
            { name: 'magic', url: './src/assets/audio/sfx/magic.wav' },
            { name: 'ui_open', url: './src/assets/audio/sfx/ui_open.wav' },
            { name: 'ui_close', url: './src/assets/audio/sfx/ui_close.wav' }
        ];
        
        for (const sfx of sfxList) {
            await this.loadSFX(sfx.name, sfx.url);
        }
    }
    
    async loadSFX(name, url) {
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            
            this.sfxPool.set(name, audioBuffer);
            console.log(`✅ SFX carregado: ${name}`);
            
        } catch (error) {
            console.warn(`⚠️ Não foi possível carregar SFX ${name}:`, error);
            // Criar SFX placeholder
            this.createPlaceholderSFX(name);
        }
    }
    
    createPlaceholderSFX(name) {
        // Criar buffer de áudio simples
        const buffer = this.audioContext.createBuffer(1, 2205, 44100);
        const data = buffer.getChannelData(0);
        
        // Gerar tom simples
        for (let i = 0; i < 2205; i++) {
            data[i] = Math.sin(i * 0.1) * 0.1;
        }
        
        this.sfxPool.set(name, buffer);
    }
    
    async loadBGM(name, url) {
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            
            return audioBuffer;
            
        } catch (error) {
            console.error(`❌ Erro ao carregar BGM ${name}:`, error);
            return null;
        }
    }
    
    playBGM(name, buffer, loop = true, fadeIn = 1) {
        if (!this.initialized || this.muted) return;
        
        // Parar BGM atual
        this.stopBGM();
        
        // Criar source
        this.bgmSource = this.audioContext.createBufferSource();
        this.bgmSource.buffer = buffer;
        this.bgmSource.loop = loop;
        
        // Conectar ao ganho do BGM
        this.bgmSource.connect(this.bgmGain);
        
        // Aplicar fade in
        if (fadeIn > 0) {
            this.bgmGain.gain.setValueAtTime(0, this.audioContext.currentTime);
            this.bgmGain.gain.linearRampToValueAtTime(
                this.volume.bgm,
                this.audioContext.currentTime + fadeIn
            );
        }
        
        // Iniciar
        this.bgmSource.start();
        this.currentBGM = name;
        
        console.log(`🎵 BGM iniciado: ${name}`);
    }
    
    stopBGM(fadeOut = 1) {
        if (!this.bgmSource) return;
        
        if (fadeOut > 0) {
            this.bgmGain.gain.setValueAtTime(this.volume.bgm, this.audioContext.currentTime);
            this.bgmGain.gain.linearRampToValueAtTime(
                0,
                this.audioContext.currentTime + fadeOut
            );
            
            // Parar após fade out
            setTimeout(() => {
                if (this.bgmSource) {
                    this.bgmSource.stop();
                    this.bgmSource.disconnect();
                    this.bgmSource = null;
                }
            }, fadeOut * 1000);
            
        } else {
            this.bgmSource.stop();
            this.bgmSource.disconnect();
            this.bgmSource = null;
        }
        
        this.currentBGM = null;
    }
    
    playSFX(name, options = {}) {
        if (!this.initialized || this.muted) return null;
        
        const buffer = this.sfxPool.get(name);
        if (!buffer) {
            console.warn(`⚠️ SFX não encontrado: ${name}`);
            return null;
        }
        
        // Configurações
        const {
            volume = 1.0,
            pitch = 1.0,
            pan = 0,
            loop = false
        } = options;
        
        // Criar source
        const source = this.audioContext.createBufferSource();
        source.buffer = buffer;
        source.loop = loop;
        
        // Criar ganho para este SFX
        const gainNode = this.audioContext.createGain();
        gainNode.gain.value = volume * this.volume.sfx;
        
        // Criar panner se necessário
        if (pan !== 0) {
            const pannerNode = this.audioContext.createStereoPanner();
            pannerNode.pan.value = pan;
            source.connect(pannerNode);
            pannerNode.connect(gainNode);
        } else {
            source.connect(gainNode);
        }
        
        // Aplicar pitch
        if (pitch !== 1.0) {
            source.playbackRate.value = pitch;
        }
        
        // Conectar ao ganho master de SFX
        gainNode.connect(this.sfxGain);
        
        // Iniciar
        source.start();
        
        // Configurar parada automática se não for loop
        if (!loop) {
            source.onended = () => {
                source.disconnect();
                gainNode.disconnect();
            };
        }
        
        return {
            source,
            stop: () => {
                source.stop();
                source.disconnect();
                gainNode.disconnect();
            },
            setVolume: (value) => {
                gainNode.gain.value = value * this.volume.sfx;
            },
            setPitch: (value) => {
                source.playbackRate.value = value;
            },
            setPan: (value) => {
                if (source.panner) {
                    source.panner.pan.value = value;
                }
            }
        };
    }
    
    playAmbient(name, buffer, options = {}) {
        if (!this.initialized || this.muted) return null;
        
        // Parar ambiente atual se existir
        this.stopAmbient(name);
        
        const {
            volume = 1.0,
            loop = true,
            fadeIn = 2
        } = options;
        
        // Criar source
        const source = this.audioContext.createBufferSource();
        source.buffer = buffer;
        source.loop = loop;
        
        // Criar ganho
        const gainNode = this.audioContext.createGain();
        gainNode.gain.value = 0;
        
        // Conectar
        source.connect(gainNode);
        gainNode.connect(this.ambientGain);
        
        // Fade in
        if (fadeIn > 0) {
            gainNode.gain.linearRampToValueAtTime(
                volume * this.volume.ambient,
                this.audioContext.currentTime + fadeIn
            );
        } else {
            gainNode.gain.value = volume * this.volume.ambient;
        }
        
        // Iniciar
        source.start();
        
        // Armazenar referência
        const ambient = { source, gainNode, volume };
        this.ambientSources.set(name, ambient);
        
        return ambient;
    }
    
    stopAmbient(name, fadeOut = 2) {
        const ambient = this.ambientSources.get(name);
        if (!ambient) return;
        
        const { source, gainNode } = ambient;
        
        if (fadeOut > 0) {
            gainNode.gain.cancelScheduledValues(this.audioContext.currentTime);
            gainNode.gain.setValueAtTime(gainNode.gain.value, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + fadeOut);
            
            setTimeout(() => {
                source.stop();
                source.disconnect();
                gainNode.disconnect();
                this.ambientSources.delete(name);
            }, fadeOut * 1000);
            
        } else {
            source.stop();
            source.disconnect();
            gainNode.disconnect();
            this.ambientSources.delete(name);
        }
    }
    
    updateVolumes() {
        if (!this.initialized) return;
        
        const now = this.audioContext.currentTime;
        
        // Atualizar volumes
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume.master, now);
        this.bgmGain.gain.setValueAtTime(this.volume.bgm, now);
        this.sfxGain.gain.setValueAtTime(this.volume.sfx, now);
        this.ambientGain.gain.setValueAtTime(this.volume.ambient, now);
    }
    
    setVolume(type, value) {
        if (type in this.volume) {
            this.volume[type] = Math.max(0, Math.min(1, value));
            this.updateVolumes();
            return true;
        }
        return false;
    }
    
    getVolume(type) {
        return this.volume[type] || 0;
    }
    
    toggleMute() {
        this.muted = !this.muted;
        this.updateVolumes();
        return this.muted;
    }
    
    setMute(muted) {
        this.muted = muted;
        this.updateVolumes();
    }
    
    // Métodos auxiliares
    resumeContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
    
    suspendContext() {
        if (this.audioContext && this.audioContext.state === 'running') {
            this.audioContext.suspend();
        }
    }
    
    // Spatial audio (simplificado)
    playSFXAtPosition(name, x, y, listenerX, listenerY) {
        // Calcular pan baseado na posição
        const dx = x - listenerX;
        const pan = Math.max(-1, Math.min(1, dx / 500)); // Ajustar conforme necessidade
        
        // Calcular volume baseado na distância
        const distance = Math.sqrt(dx * dx + (y - listenerY) * (y - listenerY));
        const maxDistance = 1000;
        const volume = Math.max(0, 1 - (distance / maxDistance));
        
        return this.playSFX(name, { pan, volume });
    }
}

// Exportar singleton
export const audio = new AudioSystem();