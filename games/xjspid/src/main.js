// ========== 蜘蛛纸牌 Spider Solitaire 经典版主入口 ==========
// 本文件为核心 JS 逻辑，涵盖算法、动画、布局、交互、兼容性等关键实现。
// 主要模块：多语言、存档、统计、核心算法、动画、布局自适应、交互、提示、胜利动画等。
// 兼容移动端与桌面端，支持响应式布局和触摸操作。

import './style.css'

import packageJson from '../package.json'
import pkpJc from '@common/images/pkp_jc.svg'
import pkpJd from '@common/images/pkp_jd.svg'
import pkpJh from '@common/images/pkp_jh.svg'
import pkpJs from '@common/images/pkp_js.svg'
import pkpQc from '@common/images/pkp_qc.svg'
import pkpQd from '@common/images/pkp_qd.svg'
import pkpQh from '@common/images/pkp_qh.svg'
import pkpQs from '@common/images/pkp_qs.svg'
import pkpKc from '@common/images/pkp_kc.svg'
import pkpKd from '@common/images/pkp_kd.svg'
import pkpKh from '@common/images/pkp_kh.svg'
import pkpKs from '@common/images/pkp_ks.svg'
import pkpBack from '@common/images/pkp_back.svg'

// 音效资源
import carddealUrl from '@common/audio/pka_carddeal.mp3'
import cardselsetUrl from '@common/audio/pka_cardselset.mp3'
import hintnomoveUrl from '@common/audio/pka_hintnomove.mp3'
import hintshownUrl from '@common/audio/pka_hintshown.mp3'
import illegalmoveUrl from '@common/audio/pka_illegalmove.mp3'
import liftoffUrl from '@common/audio/pka_liftoff.mp3'
import tofoundUrl from '@common/audio/pka_tofound.mp3'
import undoUrl from '@common/audio/pka_undo.mp3'
import winUrl from '@common/audio/pka_win.mp3'

(function() {
    // 为 Canvas 添加 roundRect 方法，用于绘制圆角矩形
    // 兼容性处理：部分浏览器不支持 roundRect，需手动扩展 CanvasRenderingContext2D 原型。
    if (!CanvasRenderingContext2D.prototype.roundRect) {
        CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
            if (w < 2 * r) r = w / 2;
            if (h < 2 * r) r = h / 2;
            this.beginPath();
            this.moveTo(x + r, y);
            this.arcTo(x + w, y, x + w, y + h, r);
            this.arcTo(x + w, y + h, x, y + h, r);
            this.arcTo(x, y + h, x, y, r);
            this.arcTo(x, y, x + w, y, r);
            this.closePath();
            return this;
        };
    }

    // ========== 音效管理器 ==========
    class SoundManager {
        constructor() {
            this.sounds = {
                carddeal: new Audio(carddealUrl),      // 发牌
                cardselset: new Audio(cardselsetUrl),  // 选牌/放牌
                hintnomove: new Audio(hintnomoveUrl),  // 无可用提示
                hintshown: new Audio(hintshownUrl),    // 显示提示
                illegalmove: new Audio(illegalmoveUrl),// 非法移动
                liftoff: new Audio(liftoffUrl),        // 拖起牌
                tofound: new Audio(tofoundUrl),        // 放入完成区
                undo: new Audio(undoUrl),              // 撤销
                win: new Audio(winUrl)                 // 胜利
            };
            
            // 设置音量
            Object.values(this.sounds).forEach(sound => {
                sound.volume = 1.0;
            });
            
            this.enabled = true;
            this.loadSettings();
        }

        loadSettings() {
            const saved = localStorage.getItem('xjspid-sound');
            if (saved !== null) {
                this.enabled = saved === 'true';
            }
        }

        saveSettings() {
            localStorage.setItem('xjspid-sound', this.enabled.toString());
        }

        toggle() {
            this.enabled = !this.enabled;
            this.saveSettings();
            return this.enabled;
        }

        play(soundName) {
            if (!this.enabled) return;
            const sound = this.sounds[soundName];
            if (sound) {
                sound.currentTime = 0;
                sound.play().catch(e => { /* 忽略自动播放限制错误 */ });
            }
        }

        stop(soundName) {
            const sound = this.sounds[soundName];
            if (sound) {
                sound.pause();
                sound.currentTime = 0;
            }
        }
    }
    const soundManager = new SoundManager();

    // 从 package.json 获取版本号
    const APP_VERSION = packageJson.version;

    const LANG = {
        zh: {
            title: "蜘蛛纸牌 - 经典版",
            headerTitle: "蜘蛛纸牌",
            buttons: { stats: "统计", options: "选项", new: "新游戏", hint: "提示", undo: "撤销" },
            status: { game: "游戏", score: "得分", time: "时间", moves: "移牌" },
            about: {
                title: "关于",
                header: "一款基于JavaScript的经典蜘蛛纸牌游戏",
                version: `v${APP_VERSION} by XHBL`,
                email: "newxhbl@hotmail.com"
            },
            newGameTitle: "新游戏",
            confirmNewGameMessage: "游戏正在进行，要开始新的一局吗？",
            replayCurrentGame: "重玩本局",
            ok: "确定", cancel: "取消", yes: "是", no: "否", close: "关闭",
            closePage: "关闭页面",
            backToGames: "返回游戏合集",
            confirmExit: "游戏正在进行，确定要退出吗？",
            confirmReturn: "游戏正在进行，确定要返回游戏合集吗？",
            settings: {
                title: "设置",
                language: "语言",
                sound: "音效",
                soundOn: "开",
                soundOff: "关",
                ok: "确定"
            },
            winTitle: "游戏胜利",
            winMessage: "恭喜你获胜了！",
            winTime: "用时",
            winScore: "得分",
            winNewHighScore: "新最高分",
            winPlayAgain: "再玩新的一局吗？",
            noMovesTitle: "无路可走",
            noMovesMessage: "当前已无路可走。\n您可以撤销上一步或开始新游戏。",
            stats: {
                title: "统计信息", played: "已玩游戏", won: "已胜游戏", rate: "获胜率",
                maxWin: "最多连胜", maxLose: "最多连败", current: "当前连局",
                reset: "重置", confirmReset: "确定要重置所有统计数据吗？", highScores: "高分榜",
                winStreakTag: "连胜", loseStreakTag: "连败"
            },
            options: {
                title: "选项",
                difficulty: "难度",
                suit1: "初级 (单花色)",
                suit2: "中级 (双花色)",
                suit4: "高级 (四花色)",
                suit1Short: "初级",
                suit2Short: "中级",
                suit4Short: "高级",
                newGameConfirm: "更改此选项将开始新游戏。\n是否继续？"
            },
            invalidMove: {
                noDealWithEmptyColumn: "有空列时不能发牌",
                notInSequence: "只能移动同花色、点数递减的牌序列",
                cannotMoveFaceDown: "不能移动背牌",
                rankMismatch: "顶牌必须比移动牌大1",
                emptyColumnAny: "空列可以放置任意牌"
            }
        },
        en: {
            title: "Spider Solitaire - Classic",
            headerTitle: "Spider Solitaire",
            buttons: { stats: "Stats", options: "Options", new: "New", hint: "Hint", undo: "Undo" },
            status: { game: "Game", score: "Score", time: "Time", moves: "Moves" },
            about: {
                title: "About",
                header: "A JavaScript-based classic Spider Solitaire game",
                version: `v${APP_VERSION} by XHBL`,
                email: "newxhbl@hotmail.com"
            },
            newGameTitle: "New Game",
            confirmNewGameMessage: "A game is in progress. Start a new game?",
            replayCurrentGame: "Replay this game",
            ok: "OK", cancel: "Cancel", yes: "Yes", no: "No", close: "Close",
            closePage: "Close page",
            backToGames: "Back to games",
            confirmExit: "A game is in progress. Are you sure you want to exit?",
            confirmReturn: "A game is in progress. Return to the game collection?",
            settings: {
                title: "Settings",
                language: "Language",
                sound: "Sound",
                soundOn: "On",
                soundOff: "Off",
                ok: "OK"
            },
            winTitle: "Game Won",
            winMessage: "You Win!",
            winTime: "Time",
            winScore: "Score",
            winNewHighScore: "New High Score",
            winPlayAgain: "Play a new game?",
            noMovesTitle: "No Moves Left",
            noMovesMessage: "No more moves available.\nYou can undo or start a new game.",
            stats: {
                title: "Statistics", played: "Games Played", won: "Games Won", rate: "Win Percentage",
                maxWin: "Longest Win Streak", maxLose: "Longest Lose Streak", current: "Current Streak",
                reset: "Reset", confirmReset: "Are you sure you want to reset all statistics?", highScores: "High Scores",
                winStreakTag: "Wins", loseStreakTag: "Losses"
            },
            options: {
                title: "Options",
                difficulty: "Difficulty",
                suit1: "Beginner (1 Suit)",
                suit2: "Intermediate (2 Suits)",
                suit4: "Advanced (4 Suits)",
                suit1Short: "Beginner",
                suit2Short: "Intermediate",
                suit4Short: "Advanced",
                newGameConfirm: "Changing this option will start a new game.\nContinue?"
            },
            invalidMove: {
                noDealWithEmptyColumn: "Cannot deal cards with empty columns",
                notInSequence: "Can only move same-suit descending sequences",
                cannotMoveFaceDown: "Cannot move face-down cards",
                rankMismatch: "Top card must be 1 rank higher",
                emptyColumnAny: "Empty column accepts any card"
            }
        }
    };

    const STORAGE_KEY = 'xjspid-savegame';
    const STATS_KEY = 'xjspid-stats';
    const LANG_KEY = 'xjspid-lang';

    // ===== 统一语言：入口模式用全局键 xjgames-lang，独立模式用私有键 =====
    const GLOBAL_LANG_KEY = 'xjgames-lang';
    function getLangKey() {
        return isFromGamesHub() ? GLOBAL_LANG_KEY : LANG_KEY;
    }
    window.addEventListener('storage', function (e) {
        if (e.key === GLOBAL_LANG_KEY && isFromGamesHub()
            && (e.newValue === 'zh' || e.newValue === 'en') && e.newValue !== currentLang) {
            setLanguage(e.newValue);
        }
    });
    // ===== 统一语言 end =====


    function setLanguage(lang) {
        currentLang = lang;
        localStorage.setItem(getLangKey(), lang);
        updateUIText();
    }

    // 判断是否从统一入口页 xjgames.html 进入（入口链接带 ?from=xjgames）
    function isFromGamesHub() {
        try {
            if (new URLSearchParams(window.location.search).get('from') === 'xjgames') return true;
            return sessionStorage.getItem('xjgamesHub') === '1';
        } catch (e) { return false; }
    }

    // 统一的"返回/关闭"动作：
    // - 从合并 PWA 入口进入 (from=xjgames&merged=1) → 返回合并入口 index.html
    // - 从独立入口进入 (from=xjgames)             → 返回入口页 xjgames.html
    // - 独立运行                                  → 关闭页面
    function closePage() {
        if (!isFromGamesHub()) { window.close(); return; }
        var merged = false;
        try { merged = sessionStorage.getItem('xjgamesHub') === '1'; } catch (e) {}
        // 用 replace 替换当前游戏页的历史记录，避免返回入口后按回退键又进入游戏
        window.location.replace(merged
            ? '../../index.html'
            : '../xjgames/xjgames.html');
    }

    const settingsOverlay = document.getElementById('settings-overlay');
    const settingsEl = {
        title: document.getElementById('settings-title'),
        langLabel: document.getElementById('settings-lang-label'),
        soundLabel: document.getElementById("settings-sound-label"),
        okBtn: document.getElementById('settings-ok'),
        closeBtn: document.getElementById('settings-close'),
        icon: document.getElementById('settings-icon'),
        langBtns: document.querySelectorAll('#settings-overlay .settings-lang-btn[data-lang]'),
        soundBtns: document.querySelectorAll("#settings-overlay .settings-sound-btn")
    };

    function showSettings() { settingsOverlay.style.display = 'block'; updateSettingsUI(); }
    function hideSettings() { settingsOverlay.style.display = 'none'; }

    function updateSettingsUI() {
        if (!settingsEl || !settingsEl.title) return;
        settingsEl.title.textContent = t('settings.title');
        settingsEl.langLabel.textContent = t('settings.language');
        settingsEl.okBtn.textContent = t('settings.ok');
        settingsEl.soundLabel.textContent = t('settings.sound');
        settingsEl.langBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.lang === currentLang));
        settingsEl.soundBtns.forEach(btn => {
            btn.textContent = btn.dataset.sound === 'on'
                ? `🔊 ${t('settings.soundOn')}` : `🔇 ${t('settings.soundOff')}`;
            btn.classList.toggle('active', (btn.dataset.sound === 'on') === soundManager.enabled);
        });
    }
    const SETTINGS_KEY = 'xjspid-settings';

    let currentLang = localStorage.getItem(getLangKey()) || (navigator.language.includes('zh') ? 'zh' : 'en');
    function t(key) {
        return key.split('.').reduce((o, k) => o && o[k], LANG[currentLang]) || key;
    }

    function updateUIText() {
        document.title = t('title');
        document.getElementById('game-title').textContent = t('headerTitle');
        // X 按钮提示：从入口进入显示"返回游戏合集"，否则"关闭页面"
        document.getElementById('window-close').title = isFromGamesHub() ? t('backToGames') : t('closePage');
        // 设置对话框文本与高亮
        if (typeof updateSettingsUI === 'function') updateSettingsUI();
        document.getElementById('stats-btn').textContent = t('buttons.stats');
        document.getElementById('options-btn').textContent = t('buttons.options');
        document.getElementById('new-game-btn').textContent = t('buttons.new');
        document.getElementById('hint-btn').textContent = t('buttons.hint');
        document.getElementById('undo-btn').textContent = t('buttons.undo');
        try { updateStatusBar(); } catch (e) {}
    }

    let gameStats = { 
        suit1: { played: 0, won: 0, winStreak: 0, maxWinStreak: 0, maxLoseStreak: 0, highScores: [] }, 
        suit2: { played: 0, won: 0, winStreak: 0, maxWinStreak: 0, maxLoseStreak: 0, highScores: [] }, 
        suit4: { played: 0, won: 0, winStreak: 0, maxWinStreak: 0, maxLoseStreak: 0, highScores: [] } 
    };
    try { Object.assign(gameStats, JSON.parse(localStorage.getItem(STATS_KEY) || '{}')); } catch(e){}

    function saveStats() { localStorage.setItem(STATS_KEY, JSON.stringify(gameStats)); }
    function updateStatsOnWin() {
        const suitKey = `suit${gameSettings.suitCount}`;
        const stats = gameStats[suitKey];
        
        stats.played++; 
        stats.won++;
        stats.winStreak = stats.winStreak > 0 ? stats.winStreak + 1 : 1;
        stats.maxWinStreak = Math.max(stats.maxWinStreak, stats.winStreak);

        const now = new Date();
        const dateStr = `${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`;
        
        stats.highScores.push({ score: game.score, date: dateStr });
        stats.highScores.sort((a, b) => b.score - a.score);
        if (stats.highScores.length > 3) {
            stats.highScores.length = 3;
        }

        saveStats();
    }
    function checkAbandonment() {
        if (game.hasMoved && !game.isWon) {
            const suitKey = `suit${gameSettings.suitCount}`;
            const stats = gameStats[suitKey];
            
            stats.played++;
            stats.winStreak = stats.winStreak < 0 ? stats.winStreak - 1 : -1;
            stats.maxLoseStreak = Math.max(stats.maxLoseStreak, Math.abs(stats.winStreak));
            saveStats();
        }
    }

    let gameSettings = { suitCount: 1 }; // 1=单花色, 2=双花色, 4=四花色
    function loadSettings() {
        try {
            const s = localStorage.getItem(SETTINGS_KEY);
            if (s) Object.assign(gameSettings, JSON.parse(s));
        } catch(e) {}
    }
    function saveSettings() {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(gameSettings));
    }
    loadSettings();

    // 伪随机数生成器
    class MSRand {
        constructor(seed) { this.seed = seed; }
        next() { this.seed = (this.seed * 214013 + 2531011) & 0xFFFFFFFF; return (this.seed >>> 16) & 0x7FFF; }
    }

    const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
    const SYMBOLS = { 'hearts':'♥', 'diamonds':'♦', 'clubs':'♣', 'spades':'♠' };
    
    // 预加载脸牌图片资源
    const faceImages = {};
    const faceImageSrcs = {
        'jc': pkpJc, 'jd': pkpJd, 'jh': pkpJh, 'js': pkpJs,
        'qc': pkpQc, 'qd': pkpQd, 'qh': pkpQh, 'qs': pkpQs,
        'kc': pkpKc, 'kd': pkpKd, 'kh': pkpKh, 'ks': pkpKs
    };
    Object.keys(faceImageSrcs).forEach(k => {
        const img = new Image();
        img.src = faceImageSrcs[k];
        faceImages[k] = img;
    });

    // 获取脸牌图片键的辅助函数
    function getFaceImageKey(card) {
        if (card.rank <= 10) return null;
        const rankChar = card.rank === 11 ? 'j' : card.rank === 12 ? 'q' : 'k';
        const suitChar = card.suit.charAt(0); // 'c', 'd', 'h', 's'
        return rankChar + suitChar;
    }

    // 预加载牌背图片资源
    const backImage = new Image();
    backImage.src = pkpBack;

    class SpiderLogic {
        constructor() { this.reset(1); }
        
        reset(seed) {
            this.seed = seed;
            this.stock = [];
            this.complete = 0; // 完成的牌组数 (0-8)
            this.completedSuits = []; // 已使用的foundation slot索引
            this.cols = Array.from({length: 10}, () => []);
            this.isWon = false;
            this.score = 500;
            this.history = [];
            this.hasMoved = false;
            this.time = 0;
            this.moves = 0;

            // 根据难度创建牌组
            let deck = [];
            const suitCount = gameSettings.suitCount;
            const suitsToUse = suitCount === 1 ? ['spades'] : 
                              suitCount === 2 ? ['spades', 'hearts'] : 
                              SUITS;
            
            // 创建8副牌 (104张)
            for (let d = 0; d < 8 / suitCount; d++) {
                for (let s = 0; s < suitCount; s++) {
                    for (let r = 1; r <= 13; r++) {
                        let suit = suitsToUse[s];
                        deck.push({ 
                            suit: suit, 
                            rank: r, 
                            isRed: (suit === 'hearts' || suit === 'diamonds'), 
                            id: `${suit}${r}_${d}_${s}`, 
                            faceUp: false 
                        });
                    }
                }
            }

            // 洗牌
            const rng = new MSRand(seed);
            for (let i = 0; i < deck.length; i++) {
                let j = deck.length - 1 - (rng.next() % (deck.length - i));
                [deck[i], deck[j]] = [deck[j], deck[i]];
            }

            // 发牌到10列 (前4列6张，后6列5张，共54张)
            let cardIdx = 0;
            for (let i = 0; i < 10; i++) {
                const cardCount = i < 4 ? 6 : 5;
                for (let j = 0; j < cardCount; j++) {
                    let card = deck[cardIdx++];
                    if (j === cardCount - 1) card.faceUp = true; // 顶牌翻开
                    this.cols[i].push(card);
                }
            }
            
            // 剩余50张牌放入发牌区
            while (cardIdx < deck.length) {
                this.stock.push(deck[cardIdx++]);
            }
        }

        saveState() {
            this.history.push(JSON.stringify({
                stock: this.stock,
                complete: this.complete,
                completedSuits: this.completedSuits,
                cols: this.cols,
                score: this.score,
                moves: this.moves
            }));
            if (this.history.length > 100) this.history.shift();
        }

        undo() {
            if (this.history.length === 0) return;
            clearSelection();
            clearHint();
            let prev = JSON.parse(this.history.pop());
            this.stock = prev.stock;
            this.complete = prev.complete;
            this.completedSuits = prev.completedSuits || [];
            this.cols = prev.cols;
            this.score = prev.score;
            this.moves = prev.moves || 0;
            renderContent();
            saveGameState();
        }

        async dealStock() {
            if (this.stock.length === 0) return;
            
            // 检查是否有空列
            const hasEmpty = this.cols.some(col => col.length === 0);
            if (hasEmpty) {
                showInvalidMoveTip('noDealWithEmptyColumn');
                return;
            }
            
            this.hasMoved = true;
            this.saveState();
            
            // 发10张牌到各列（先计算动画位置，再移除牌）
            const cardsToDeal = this.stock.slice(0, 10);
            soundManager.play('carddeal');
            await animateDealStock(cardsToDeal);
            
            // 动画完成后才真正移除牌
            this.stock.splice(0, 10);
            
            cardsToDeal.forEach((c, i) => {
                c.faceUp = true;
                this.cols[i].push(c);
            });
            
            this.moves++;
            renderContent();
            
            // 检查是否有完成的牌组
            await this.checkComplete();
            
            saveGameState();
        }

        // 检查并移除完成的K-A序列
        async checkComplete() {
            for (let i = 0; i < 10; i++) {
                const col = this.cols[i];
                if (col.length < 13) continue;
                
                // 检查最后13张是否为同花色K-A
                const last13 = col.slice(-13);
                const suit = last13[0].suit;
                let isComplete = true;
                
                for (let j = 0; j < 13; j++) {
                    if (last13[j].suit !== suit || last13[j].rank !== 13 - j) {
                        isComplete = false;
                        break;
                    }
                }
                
                if (isComplete) {
                    // 计算每张牌的起始位置(在移除之前)
                    const colLength = col.length;
                    const startPositions = [];
                    for (let j = 0; j < 13; j++) {
                        const cardIndex = colLength - 13 + j;
                        startPositions.push(getCardPosition({ type: 'cols', idx: i }, cardIndex));
                    }

                    // 移除这13张牌
                    const removedCards = col.splice(-13);
                    this.score += 100;
                    soundManager.play('tofound');

                    // 找到对应花色的可用slot
                    const suit = removedCards[0].suit;
                    const suitCount = gameSettings.suitCount;
                    const suitsToUse = suitCount === 1 ? ['spades'] :
                                      suitCount === 2 ? ['spades', 'hearts'] :
                                      SUITS;
                    const suitIndexInSuits = suitsToUse.indexOf(suit);

                    // 找到第一个匹配花色的可用slot
                    let completeIdx = -1;
                    const usedSlots = this.completedSuits || [];
                    const usedSlotIndices = usedSlots.map(s => s.slotIdx);
                    for (let s = 0; s < 8; s++) {
                        const slotSuitIndex = s % suitCount;
                        if (slotSuitIndex === suitIndexInSuits && !usedSlotIndices.includes(s)) {
                            completeIdx = s;
                            break;
                        }
                    }

                    // 记录这个slot已经被使用,并保存花色信息
                    if (completeIdx !== -1) {
                        if (!this.completedSuits) {
                            this.completedSuits = [];
                        }
                        // 保存slot索引和对应的花色
                        this.completedSuits.push({
                            slotIdx: completeIdx,
                            suit: suit
                        });
                        this.complete++;
                    }

                    // 检查是否需要翻开新的顶牌
                    const cardToFlip = (col.length > 0 && !col[col.length - 1].faceUp) ? col[col.length - 1] : null;

                    // 先渲染内容,移除原来的牌(背牌还是背面)
                    // 此时this.complete已经增加,但我们可以通过传入参数控制是否显示foundation
                    renderContent(true); // 传入true表示不显示刚完成的foundation

                    // 播放收牌动画
                    await animateCompleteToFoundation(removedCards, startPositions, completeIdx);

                    // 收牌动画结束后,重新渲染内容(显示K牌)
                    renderContent();

                    // 收牌动画后再翻牌
                    if (cardToFlip) {
                        cardToFlip.faceUp = true;
                        renderContent(); // 重新渲染,显示正面
                        await animateFlip(cardToFlip.id); // 播放翻牌动画
                    }

                    // 检查胜利
                    if (this.complete === 8) {
                        this.isWon = true;
                        handleGameWin();
                    }
                }
            }
        }

        getHints() {
            const hints = [];
            
            // 检查每列可移动的牌
            for (let i = 0; i < 10; i++) {
                const col = this.cols[i];
                if (col.length === 0) continue;
                
                // 找到第一张正面朝上的牌
                let firstUp = col.findIndex(c => c.faceUp);
                if (firstUp === -1) continue;
                
                // 检查从firstUp开始的每个位置
                for (let startIdx = firstUp; startIdx < col.length; startIdx++) {
                    const cards = col.slice(startIdx);
                    
                    // 验证是否为合法序列 (同花色递减)
                    let valid = true;
                    for (let j = 0; j < cards.length - 1; j++) {
                        if (cards[j].suit !== cards[j+1].suit || 
                            cards[j].rank !== cards[j+1].rank + 1) {
                            valid = false;
                            break;
                        }
                    }
                    if (!valid) continue;
                    
                    const topCard = cards[0];
                    
                    // 检查可以移动到哪些列
                    for (let j = 0; j < 10; j++) {
                        if (i === j) continue;
                        
                        const targetCol = this.cols[j];
                        if (targetCol.length === 0) {
                            // 空列可以放任意牌，但优先级较低
                            if (startIdx > firstUp) { // 只有能翻开新牌时才提示
                                hints.push({ 
                                    src: { type: 'cols', idx: i, cardIdx: startIdx }, 
                                    dest: { type: 'cols', idx: j }, 
                                    score: 10 
                                });
                            }
                        } else {
                            const targetTop = targetCol[targetCol.length - 1];
                            if (targetTop.rank === topCard.rank + 1) {
                                // 可以叠放
                                let score = 50;
                                // 如果目标列顶牌花色相同，优先级更高
                                if (targetTop.suit === topCard.suit) score += 30;
                                // 如果能翻开新牌，优先级更高
                                if (startIdx > firstUp) score += 20;
                                
                                hints.push({ 
                                    src: { type: 'cols', idx: i, cardIdx: startIdx }, 
                                    dest: { type: 'cols', idx: j }, 
                                    score: score 
                                });
                            }
                        }
                    }
                }
            }
            
            // 按分数排序
            hints.sort((a, b) => b.score - a.score);
            
            // 如果没有可移动的牌，且发牌区还有牌，则提示发牌
            if (hints.length === 0 && this.stock.length > 0) {
                hints.push({ src: { type: 'stock' }, score: 0 });
            }
            
            return hints;
        }

        async move(cards, from, to, animate = true) {
            this.saveState();
            if (!this.hasMoved) this.hasMoved = true;

            let cardToFlip = null;
            if (from.type === 'cols') {
                let col = this.cols[from.idx];
                if (col.length > cards.length && !col[col.length - cards.length - 1].faceUp) {
                    cardToFlip = col[col.length - cards.length - 1];
                }
            }

            if (animate) {
                await animateMove(cards, from, to);
            }

            // 从源位置移除
            if (from.type === 'cols') {
                this.cols[from.idx].splice(from.cardIdx, cards.length);
            }

            // 添加到目标位置
            if (to.type === 'cols') {
                this.cols[to.idx].push(...cards);
                soundManager.play('cardselset');
            }

            // 翻牌
            if (cardToFlip) {
                cardToFlip.faceUp = true;
            }
            
            this.moves++;
            this.score = Math.max(0, this.score - 1); // 每次移动扣1分

            renderContent();
            
            if (cardToFlip) {
                await animateFlip(cardToFlip.id);
            }
            
            // 检查完成的牌组
            await this.checkComplete();
            
            // 死局检测
            if (!this.isWon && this.getHints().length === 0) {
                soundManager.play('hintnomove');
                showMessageBox({
                    title: t('noMovesTitle'),
                    message: t('noMovesMessage'),
                    type: 'error',
                    buttons: 'ok'
                });
            }
            
            saveGameState();
        }
    }

    const game = new SpiderLogic();
    let layout = { cardW: 71, cardH: 96, paddingX: 10, paddingY: 10, colGap: 10, rowGap: 20 };
    let gameTimer = null;
    let drag = null;
    let selection = null;
    let currentHints = [];
    let currentHintIndex = 0;
    let lastTapTime = 0;
    let lastTapCardId = null;
    const DOUBLE_TAP_DELAY = 300;
    let invalidTipElement = null;
    let invalidTipTimeout = null;
    let invalidTipLock = false;

    // 动画辅助函数
    function getCardPosition(pos, cardIndex) {
        let x = 0, y = 0;
        if (pos.type === 'stock') {
            x = layout.stockPos.x;
            y = layout.stockPos.y;
        } else if (pos.type === 'cols') {
            x = layout.colsXPos[pos.idx];
            y = layout.tableauY;
            const col = game.cols[pos.idx];
            for (let i = 0; i < cardIndex && i < col.length; i++) {
                y += col[i].faceUp ? layout.stackYOffsetUp : layout.stackYOffsetDown;
            }
        }
        return { x, y };
    }

    async function animateMove(cards, from, to) {
        if (typeof clearSelection === 'function') clearSelection();
        const duration = 150;
        const canvas = document.getElementById('canvas');
        const flyers = [];

        let startIdx = from.cardIdx !== undefined ? from.cardIdx : game.cols[from.idx].length - cards.length;
        let destIdx = game.cols[to.idx].length;

        for (let i = 0; i < cards.length; i++) {
            const card = cards[i];
            const startPos = getCardPosition(from, startIdx + i);
            
            const el = document.createElement('div');
            el.className = `card ${card.isRed ? 'red' : 'black'}`;
            el.style.width = `${layout.cardW}px`;
            el.style.height = `${layout.cardH}px`;
            el.style.position = 'absolute';
            el.style.left = `${startPos.x}px`;
            el.style.top = `${startPos.y}px`;
            el.style.zIndex = 1000 + i;
            el.style.transition = `left ${duration}ms ease-out, top ${duration}ms ease-out`;
            el.style.pointerEvents = 'none';
            el.classList.add('selected');
            
            let fontSize = Math.max(10, Math.floor(layout.stackYOffsetUp * 0.90));
            const paddingX = (window.innerWidth <= 600 || window.innerHeight <= 500) ? 4 : 8;
            if (fontSize * 2.2 > layout.cardW - paddingX) {
                fontSize = Math.floor((layout.cardW - paddingX) / 2.2);
            }
            el.style.fontSize = `${fontSize}px`;
            
            const rank = card.rank === 1 ? 'A' : card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : card.rank === 13 ? 'K' : card.rank;

            if (card.rank > 10) {
                const f = getFaceImageKey(card);
                el.innerHTML = `<img src="${faceImageSrcs[f]}" class="face-img" alt="${f}">` +
                                `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[card.suit]}</span></div></div>`;
            } else {
                const bigSuitSize = Math.max(20, Math.floor(layout.cardW * 0.9));
                el.innerHTML = `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[card.suit]}</span></div><div class="suit-l" style="font-size:${bigSuitSize}px">${SYMBOLS[card.suit]}</div></div>`;
            }

            const originalEl = document.querySelector(`.card[data-id="${card.id}"]`);
            if (originalEl) originalEl.style.visibility = 'hidden';

            canvas.appendChild(el);
            flyers.push({ el, index: i });
        }

        if (flyers.length > 0) flyers[0].el.getBoundingClientRect();

        flyers.forEach(({ el, index }) => {
            const destPos = getCardPosition(to, destIdx + index);
            el.style.left = `${destPos.x}px`;
            el.style.top = `${destPos.y}px`;
        });

        await new Promise(r => setTimeout(r, duration));
        flyers.forEach(f => f.el.remove());
    }

    async function animateFlip(cardId) {
        const el = document.querySelector(`.card[data-id="${cardId}"]`);
        if (!el) return;
        
        el.classList.add('flipping');
        await new Promise(r => setTimeout(r, 200));
        el.classList.remove('flipping');
    }

    async function animateDealStock(cards) {
        const duration = 150;
        const canvas = document.getElementById('canvas');
        const flyers = [];

        // 计算发牌堆最右侧牌的位置（当前可点击的牌）
        const dealCount = Math.ceil(game.stock.length / 10);
        const stockStackOffset = Math.floor(layout.cardW * 0.16);
        const stockX = layout.stockPos.x + (dealCount - 1) * stockStackOffset;

        // 创建一张背牌代表整叠牌
        const el = document.createElement('div');
        el.className = 'card back';
        el.style.width = `${layout.cardW}px`;
        el.style.height = `${layout.cardH}px`;
        el.style.position = 'absolute';
        el.style.left = `${stockX}px`;
        el.style.top = `${layout.stockPos.y}px`;
        el.style.zIndex = 1000;
        el.style.pointerEvents = 'none';

        canvas.appendChild(el);

        // 不隐藏发牌堆的背牌，让翻转牌在上面翻转

        // 强制浏览器重排
        el.getBoundingClientRect();

        // 原地翻转动画（整叠牌翻转）
        el.classList.add('flipping');
        
        // 在翻转中途（100ms）切换为正面（显示第一张牌）
        setTimeout(() => {
            el.classList.remove('back');
            el.classList.add(cards[0].isRed ? 'red' : 'black');
            
            let fontSize = Math.max(10, Math.floor(layout.stackYOffsetUp * 0.90));
            const paddingX = (window.innerWidth <= 600 || window.innerHeight <= 500) ? 4 : 8;
            if (fontSize * 2.2 > layout.cardW - paddingX) {
                fontSize = Math.floor((layout.cardW - paddingX) / 2.2);
            }
            el.style.fontSize = `${fontSize}px`;
            
            const rank = cards[0].rank === 1 ? 'A' : cards[0].rank === 11 ? 'J' : cards[0].rank === 12 ? 'Q' : cards[0].rank === 13 ? 'K' : cards[0].rank;

            if (cards[0].rank > 10) {
                const f = getFaceImageKey(cards[0]);
                el.innerHTML = `<img src="${faceImageSrcs[f]}" class="face-img" alt="${f}">` +
                                `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[cards[0].suit]}</span></div></div>`;
            } else {
                const bigSuitSize = Math.max(20, Math.floor(layout.cardW * 0.9));
                el.innerHTML = `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[cards[0].suit]}</span></div><div class="suit-l" style="font-size:${bigSuitSize}px">${SYMBOLS[cards[0].suit]}</div></div>`;
            }
        }, 100);

        // 等待翻转完成
        await new Promise(r => setTimeout(r, 200));

        // 移除翻转的牌
        el.remove();

        // 创建10张牌并飞到各列
        for (let i = 0; i < cards.length; i++) {
            const card = cards[i];
            const startPos = { x: stockX, y: layout.stockPos.y };
            
            const cardEl = document.createElement('div');
            cardEl.className = `card ${card.isRed ? 'red' : 'black'}`;
            cardEl.style.width = `${layout.cardW}px`;
            cardEl.style.height = `${layout.cardH}px`;
            cardEl.style.position = 'absolute';
            cardEl.style.left = `${startPos.x}px`;
            cardEl.style.top = `${startPos.y}px`;
            cardEl.style.zIndex = 1000 + i;
            cardEl.style.pointerEvents = 'none';
            cardEl.style.transition = `left ${duration}ms ease-out, top ${duration}ms ease-out`;
            
            let fontSize = Math.max(10, Math.floor(layout.stackYOffsetUp * 0.90));
            const paddingX = (window.innerWidth <= 600 || window.innerHeight <= 500) ? 4 : 8;
            if (fontSize * 2.2 > layout.cardW - paddingX) {
                fontSize = Math.floor((layout.cardW - paddingX) / 2.2);
            }
            cardEl.style.fontSize = `${fontSize}px`;
            
            const rank = card.rank === 1 ? 'A' : card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : card.rank === 13 ? 'K' : card.rank;

            if (card.rank > 10) {
                const f = getFaceImageKey(card);
                cardEl.innerHTML = `<img src="${faceImageSrcs[f]}" class="face-img" alt="${f}">` +
                                  `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[card.suit]}</span></div></div>`;
            } else {
                const bigSuitSize = Math.max(20, Math.floor(layout.cardW * 0.9));
                cardEl.innerHTML = `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[card.suit]}</span></div><div class="suit-l" style="font-size:${bigSuitSize}px">${SYMBOLS[card.suit]}</div></div>`;
            }

            canvas.appendChild(cardEl);
            flyers.push({ el: cardEl, card, index: i });
        }

        // 强制浏览器重排
        if (flyers.length > 0) flyers[0].el.getBoundingClientRect();

        // 飞行动画到各列
        flyers.forEach(({ el, card, index }) => {
            const destPos = getCardPosition({ type: 'cols', idx: index }, game.cols[index].length);
            el.style.left = `${destPos.x}px`;
            el.style.top = `${destPos.y}px`;
        });

        await new Promise(r => setTimeout(r, duration));
        flyers.forEach(f => f.el.remove());
        
        // 停止发牌音效
        soundManager.stop('carddeal');
    }

    // 收牌到foundation动画 - 从A到K逐张飞入收牌区
    async function animateCompleteToFoundation(cards, startPositions, completeIdx) {
        const duration = 80;
        const canvas = document.getElementById('canvas');
        const flyers = [];

        // 创建13张牌,从K到A(与发牌动画相反)
        for (let i = 0; i < cards.length; i++) {
            const card = cards[i]; // cards是从K到A的顺序
            const startPos = startPositions[i]; // 使用传入的起始位置

            const cardEl = document.createElement('div');
            cardEl.className = `card ${card.isRed ? 'red' : 'black'}`;
            cardEl.style.width = `${layout.cardW}px`;
            cardEl.style.height = `${layout.cardH}px`;
            cardEl.style.position = 'absolute';
            cardEl.style.left = `${startPos.x}px`;
            cardEl.style.top = `${startPos.y}px`;
            cardEl.style.zIndex = 1000 + i;
            cardEl.style.pointerEvents = 'none';
            cardEl.style.transition = `left ${duration}ms ease-out, top ${duration}ms ease-out`;

            let fontSize = Math.max(10, Math.floor(layout.stackYOffsetUp * 0.90));
            const paddingX = (window.innerWidth <= 600 || window.innerHeight <= 500) ? 4 : 8;
            if (fontSize * 2.2 > layout.cardW - paddingX) {
                fontSize = Math.floor((layout.cardW - paddingX) / 2.2);
            }
            cardEl.style.fontSize = `${fontSize}px`;

            const rank = card.rank === 1 ? 'A' : card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : card.rank === 13 ? 'K' : card.rank;

            if (card.rank > 10) {
                const f = getFaceImageKey(card);
                cardEl.innerHTML = `<img src="${faceImageSrcs[f]}" class="face-img" alt="${f}">` +
                                  `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[card.suit]}</span></div></div>`;
            } else {
                const bigSuitSize = Math.max(20, Math.floor(layout.cardW * 0.9));
                cardEl.innerHTML = `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[card.suit]}</span></div><div class="suit-l" style="font-size:${bigSuitSize}px">${SYMBOLS[card.suit]}</div></div>`;
            }

            canvas.appendChild(cardEl);
            flyers.push({ el: cardEl, card, index: i });
        }

        // 强制浏览器重排
        if (flyers.length > 0) flyers[0].el.getBoundingClientRect();

        // 飞行动画到收牌区,按照A->K的顺序飞入(与cards数组顺序相反)
        // cards数组是[K,Q,J,...,A],所以需要反向飞入
        for (let i = flyers.length - 1; i >= 0; i--) {
            const { el, card } = flyers[i];
            const destPos = layout.completePos[completeIdx];
            el.style.left = `${destPos.x}px`;
            el.style.top = `${destPos.y}px`;

            // 等待动画完成
            await new Promise(r => setTimeout(r, duration));

            // 移除之前的牌(索引大于i的牌)
            for (let j = i + 1; j < flyers.length; j++) {
                if (flyers[j] && flyers[j].el && flyers[j].el.parentNode) {
                    flyers[j].el.remove();
                }
            }

            // 将当前飞行的牌设置为非飞牌,并降低z-index,使其成为foundation的一部分
            el.style.zIndex = 100;
            el.style.pointerEvents = 'auto';
        }

        // 动画结束后,移除最后一张飞行的牌,让renderContent重新渲染
        flyers.forEach(f => {
            if (f.el.parentNode) f.el.remove();
        });
    }

    function calculateLayout() {
        const vw = document.documentElement.clientWidth;
        const vh = document.documentElement.clientHeight;
        const pageContainer = document.querySelector('.page-container');
        const topBar = document.querySelector('.top-info');
        const bottomBar = document.querySelector('.bottom-controls');
        const statusBar = document.querySelector('.status-bar');
        
        // 先切换CSS类
        const isLandscapeWide = (vw / vh >= 2) && (vh < 500);
        pageContainer.classList.toggle('landscape-wide', isLandscapeWide);
        
        // 强制重排，确保CSS样式已应用
        void bottomBar.offsetHeight;
        
        // 再获取高度（在切换CSS类之后）
        const topBarH = topBar.offsetHeight;
        const bottomBarH = bottomBar.offsetHeight;
        const statusBarH = statusBar.offsetHeight;

        const canvasVpHeight = Math.max(400, vh);
        const sidebarWrapper = document.querySelector('.sidebar-wrapper');
        const bottomBarWidth = isLandscapeWide ? sidebarWrapper.offsetWidth : 0;

        let mode = 'pc';
        if (vw <= 640) mode = 'phone';
        else if (vw <= 1024) mode = 'tablet';

        const basePaddingX = { phone: 1, tablet: 5, pc: 20 }[mode];
        const baseColGap = { phone: 1, tablet: 4, pc: 8 }[mode];
        
        let vMode = 'pc';
        if (canvasVpHeight <= 600) vMode = 'phone';
        else if (canvasVpHeight <= 1000) vMode = 'tablet';

        const basePaddingY = 5;
        const gapValues = { phone: 10, tablet: 15, pc: 20 };
        const baseRowGap = Math.min(gapValues[mode], gapValues[vMode]);

        const cardAspectRatio = 96 / 71;
        
        const availableW = Math.max(320, isLandscapeWide ? vw - bottomBarWidth : vw);
        const cardW_limitX10 = (availableW - (2 * basePaddingX) - (9 * baseColGap)) / 10;

        const availableH = canvasVpHeight - topBarH - (isLandscapeWide ? 0 : (bottomBarH + statusBarH));

        // 动态计算STACK_OFFSET_RATIO
        let STACK_OFFSET_RATIO;
        if (canvasVpHeight < 500) {
            STACK_OFFSET_RATIO = 0.24;
        } else if (canvasVpHeight < 600) {
            // 500-600之间线性插值：0.24 -> 0.32
            STACK_OFFSET_RATIO = 0.24 + (0.32 - 0.24) * (canvasVpHeight - 500) / (600 - 500);
        } else {
            STACK_OFFSET_RATIO = 0.32;
        }

        const verticalFixedSpace = basePaddingY + baseRowGap + basePaddingY;
        const verticalFactor = 2 + (12 * STACK_OFFSET_RATIO);

        let cardH_height = (availableH - verticalFixedSpace) / verticalFactor;
        if (cardH_height <= 0) cardH_height = 50;
        let cardW_height = cardH_height / cardAspectRatio;

        let cardW = Math.min(cardW_limitX10, cardW_height);
        cardW = Math.max(30, cardW);

        layout.cardW = Math.floor(cardW);
        layout.cardH = Math.floor(cardW * cardAspectRatio);

        layout.colGap = baseColGap;
        layout.paddingX = basePaddingX;
        layout.paddingY = basePaddingY;
        layout.rowGap = baseRowGap;
        layout.stackYOffsetUp = Math.floor(layout.cardH * STACK_OFFSET_RATIO);
        layout.stackYOffsetDown = Math.floor(layout.cardH * 0.08);

        const totalWidth = 10 * layout.cardW + 9 * layout.colGap;
        const gameAreaWidth = totalWidth + 2 * basePaddingX;
        const containerW = isLandscapeWide ? gameAreaWidth + bottomBarWidth : gameAreaWidth;
        pageContainer.style.width = `${containerW}px`;

        topBar.style.paddingLeft = `${basePaddingX}px`;
        if (isLandscapeWide) {
            topBar.style.paddingRight = '4px';
        } else {
            topBar.style.paddingRight = `${basePaddingX}px`;
        }
        if (!isLandscapeWide) {
            statusBar.style.paddingLeft = `${basePaddingX}px`;
            statusBar.style.paddingRight = `${basePaddingX}px`;
        } else {
            statusBar.style.paddingLeft = '0px';
            statusBar.style.paddingRight = '0px';
        }
        if (!isLandscapeWide) {
            bottomBar.style.paddingLeft = `${basePaddingX}px`;
            bottomBar.style.paddingRight = `${basePaddingX}px`;
        }

        // 计算坐标位置
        layout.stockPos = { x: layout.paddingX, y: layout.paddingY };
        layout.completePos = [];
        for (let i = 0; i < 8; i++) {
            layout.completePos[i] = { 
                x: layout.paddingX + (i + 2) * (layout.cardW + layout.colGap), 
                y: layout.paddingY 
            };
        }
        layout.colsXPos = [];
        for (let i = 0; i < 10; i++) {
            layout.colsXPos[i] = layout.paddingX + i * (layout.cardW + layout.colGap);
        }
        layout.tableauY = layout.paddingY + layout.cardH + layout.rowGap;
    }

    function renderContent(hideLastComplete = false) {
        const colY = layout.tableauY;
        const canvas = document.getElementById('canvas');
        const stockGroup = document.getElementById('stock-group');
        const completeGroup = document.getElementById('complete-group');

        stockGroup.innerHTML = '';
        completeGroup.innerHTML = '';

        const bgSlotStyle = `width:${layout.cardW}px; height:${layout.cardH}px;`;

        // 发牌区槽位 - 不显示slot背景
        const stockSlot = document.createElement('div');
        stockSlot.id = 'stock-slot';
        // 不添加 .slot 类,不设置背景样式
        if (game.stock.length > 0) {
            stockSlot.onmousedown = (e) => { if (e.button === 0) { clearHint(); game.dealStock(); } };
            stockSlot.ontouchstart = (e) => { if (e.touches.length <= 1) { e.preventDefault(); clearHint(); game.dealStock(); } };
        }
        stockGroup.appendChild(stockSlot);

        // 完成区槽位 - 根据难度显示对应花色
        const suitCount = gameSettings.suitCount;
        const suitsToUse = suitCount === 1 ? ['spades'] :
                          suitCount === 2 ? ['spades', 'hearts'] :
                          SUITS;

        for (let i = 0; i < 8; i++) {
            const f = document.createElement('div');
            f.className = 'slot';
            f.style.cssText = bgSlotStyle;

            // 设置对应的花色图标
            const suitIndex = i % suitCount;
            const suit = suitsToUse[suitIndex];
            const symbol = SYMBOLS[suit];
            const isRed = suit === 'hearts' || suit === 'diamonds';

            // 使用 CSS 变量存储花色符号
            f.style.setProperty('--suit-symbol', `'${symbol}'`);
            f.style.setProperty('--suit-color', isRed ? 'rgba(255, 0, 0, 0.1)' : 'rgba(0, 0, 0, 0.15)');

            completeGroup.appendChild(f);
        }
        completeGroup.style.gap = `${layout.colGap}px`;

        // 定位布局分组
        const topRowW = 10 * layout.cardW + 9 * layout.colGap;
        document.getElementById('bg-slots').style.cssText = `left:${layout.paddingX}px; top:${layout.paddingY}px; width:${topRowW}px;`;
        
        document.documentElement.style.setProperty('--bg-icon-size', `${Math.floor(layout.cardH * 0.6)}px`);

        document.querySelectorAll('.card').forEach(el => el.remove());

        // 发牌区 - 显示5张背牌，每张代表一次发牌(10张)
        if (game.stock.length > 0) {
            // 计算剩余发牌次数 (每次发10张)
            const dealCount = Math.ceil(game.stock.length / 10);
            const stockStackOffset = Math.floor(layout.cardW * 0.16); // 16%露出
            
            // 从左到右堆叠，最右侧是可点击的
            for (let i = 0; i < dealCount; i++) {
                const offset = i * stockStackOffset;
                const isTopmost = (i === dealCount - 1); // 最右侧的牌可点击
                createAndPlaceCard(null, {type:'stock', stackIdx: i}, layout.stockPos.x + offset, layout.stockPos.y, false, true, false, isTopmost);
            }
        }

        // 完成区
        const completedSlots = game.completedSuits || [];
        for (let i = 0; i < completedSlots.length; i++) {
            const slotInfo = completedSlots[i];
            const slotIdx = slotInfo.slotIdx;
            const suit = slotInfo.suit;
            const isRed = suit === 'hearts' || suit === 'diamonds';

            // 如果hideLastComplete为true,不显示最后一个完成的foundation
            if (hideLastComplete && i === completedSlots.length - 1) {
                continue;
            }
            let card = { suit: suit, rank: 13, isRed: isRed, id: `complete${i}`, faceUp: true };
            createAndPlaceCard(card, {type:'complete', idx:slotIdx}, layout.completePos[slotIdx].x, layout.completePos[slotIdx].y, false);
        }

        // Tableau
        game.cols.forEach((col, i) => {
            let currentY = colY;
            col.forEach((c, j) => {
                const isDraggable = c.faceUp; 
                createAndPlaceCard(c, {type:'cols', idx:i, cardIdx:j}, layout.colsXPos[i], currentY, isDraggable, !c.faceUp);
                currentY += c.faceUp ? layout.stackYOffsetUp : layout.stackYOffsetDown;
            });
        });

        updateStatusBar();
        
        let maxColHeight = 0;
        game.cols.forEach(col => {
            if (col.length === 0) return;
            let colHeight = 0;
            for (let i = 0; i < col.length - 1; i++) {
                colHeight += col[i].faceUp ? layout.stackYOffsetUp : layout.stackYOffsetDown;
            }
            colHeight += layout.cardH;
            if (colHeight > maxColHeight) maxColHeight = colHeight;
        });

        // 计算实际需要的最小高度
        const minH = colY + Math.max(layout.cardH, maxColHeight);
        canvas.style.minHeight = `${minH + 5}px`;
    }

    function createAndPlaceCard(card, pos, x, y, isDraggable, isBack = false, isInactive = false, isClickable = true) {
        const div = document.createElement('div');
        div.style.width = `${layout.cardW}px`;
        div.style.height = `${layout.cardH}px`;
        div.style.left = `${x}px`;
        div.style.top = `${y}px`;
        div.posData = pos;
        
        if (isBack) {
            div.className = 'card back';
            if (pos.type === 'stock' && isClickable) {
                div.onmousedown = (e) => { if (e.button === 0) { clearHint(); game.dealStock(); } };
                div.ontouchstart = (e) => { if (e.touches.length <= 1) { e.preventDefault(); clearHint(); game.dealStock(); } };
            }
        } else {
            div.className = `card ${card.isRed ? 'red' : 'black'}`;
            if (isInactive) div.classList.add('inactive');
            div.dataset.id = card.id;
            
            let fontSize = Math.max(10, Math.floor(layout.stackYOffsetUp * 0.90));
            const paddingX = (window.innerWidth <= 600 || window.innerHeight <= 500) ? 4 : 8;
            if (fontSize * 2.2 > layout.cardW - paddingX) {
                fontSize = Math.floor((layout.cardW - paddingX) / 2.2);
            }
            div.style.fontSize = `${fontSize}px`;

            const rank = card.rank === 1 ? 'A' : card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : card.rank === 13 ? 'K' : card.rank;

            if (card.rank > 10) {
                const f = getFaceImageKey(card);
                div.innerHTML = `<img src="${faceImageSrcs[f]}" class="face-img" alt="${f}">` +
                                `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[card.suit]}</span></div></div>`;
            } else {
                const bigSuitSize = Math.max(20, Math.floor(layout.cardW * 0.9));
                div.innerHTML = `<div class="card-inner"><div class="card-header"><span class="rank">${rank}</span><span class="suit-s">${SYMBOLS[card.suit]}</span></div><div class="suit-l" style="font-size:${bigSuitSize}px">${SYMBOLS[card.suit]}</div></div>`;
            }
            
            if (isDraggable) {
                div.classList.add('draggable');
                div.onmousedown = (e) => { if (e.button===0) startDrag(e, card, pos); };
                div.ontouchstart = (e) => { if (e.touches.length <= 1) startTouchDrag(e, card, pos); };
            }
        }
        document.getElementById('canvas').appendChild(div);
    }

    // --- 交互逻辑 ---
    let skipNextClick = false;
    
    function startDrag(e, card, pos) {
        let cards = [card], els = [];
        if (pos.type === 'cols') {
            // 检查是否为背牌
            if (!card.faceUp) {
                showInvalidMoveTip('cannotMoveFaceDown');
                return;
            }
            
            const col = game.cols[pos.idx];
            cards = col.slice(pos.cardIdx);
            // 验证牌堆合法性 (同花色递减)
            for (let i = 0; i < cards.length - 1; i++) {
                if (cards[i].suit !== cards[i+1].suit || cards[i].rank !== cards[i+1].rank + 1) {
                    showInvalidMoveTip('notInSequence');
                    return;
                }
            }
        }
        
        if (pos.type === 'cols') {
            const allCards = Array.from(document.querySelectorAll('#canvas .card'));
            const ids = cards.map(c => c.id);
            els = allCards.filter(el => ids.includes(el.dataset.id));
            els.sort((a,b) => ids.indexOf(a.dataset.id) - ids.indexOf(b.dataset.id));
        } else {
            els = [e.currentTarget];
        }

        const rect = els[0].getBoundingClientRect();
        drag = {
            cards, from: pos, els,
            ox: e.clientX - rect.left, oy: e.clientY - rect.top,
            startX: e.clientX, startY: e.clientY,
            moved: false
        };

        const move = (ev) => {
            if (!drag.moved && (Math.abs(ev.clientX - drag.startX) > 5 || Math.abs(ev.clientY - drag.startY) > 5)) {
                drag.moved = true;
                soundManager.play('liftoff'); // 只在真正拖拽移动时播放
                clearSelection();
                els.forEach(el => { el.classList.add('dragging'); el.classList.add('selected'); });
            }
            if (drag.moved) {
                const canvasRect = document.getElementById('canvas').getBoundingClientRect();
                els.forEach((el, i) => {
                    el.style.left = (ev.clientX - canvasRect.left - drag.ox) + 'px';
                    el.style.top = (ev.clientY - canvasRect.top - drag.oy + i * layout.stackYOffsetUp) + 'px';
                });
            }
        };
        const up = (ev) => {
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
            
            if (drag) {
                if (drag.moved) {
                    finishDrag(ev);
                } else {
                    handleClick(drag.cards[0], drag.from);
                }
            }
            drag = null;
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    }

    function startTouchDrag(e, card, pos) {
        const t = e.touches[0];
        let cards = [card], els = [];
        if (pos.type === 'cols') {
            // 检查是否为背牌
            if (!card.faceUp) {
                showInvalidMoveTip('cannotMoveFaceDown');
                return;
            }
            
            const col = game.cols[pos.idx];
            cards = col.slice(pos.cardIdx);
            for (let i = 0; i < cards.length - 1; i++) {
                if (cards[i].suit !== cards[i+1].suit || cards[i].rank !== cards[i+1].rank + 1) {
                    showInvalidMoveTip('notInSequence');
                    return;
                }
            }
            const allCards = Array.from(document.querySelectorAll('#canvas .card'));
            const ids = cards.map(c => c.id);
            els = allCards.filter(el => ids.includes(el.dataset.id));
            els.sort((a,b) => ids.indexOf(a.dataset.id) - ids.indexOf(b.dataset.id));
        } else {
            els = [e.currentTarget];
        }

        const rect = els[0].getBoundingClientRect();
        drag = {
            cards, from: pos, els,
            ox: t.clientX - rect.left, oy: t.clientY - rect.top,
            startX: t.clientX, startY: t.clientY, moved: false
        };

        const move = (ev) => {
            const tt = ev.touches[0];
            if (!drag.moved && (Math.abs(tt.clientX - drag.startX) > 5 || Math.abs(tt.clientY - drag.startY) > 5)) {
                drag.moved = true;
                soundManager.play('liftoff'); // 只在真正拖拽移动时播放
                clearSelection();
                els.forEach(el => { el.classList.add('dragging'); el.classList.add('selected'); });
            }
            if (drag.moved) {
                if(ev.cancelable) ev.preventDefault();
                const canvasRect = document.getElementById('canvas').getBoundingClientRect();
                els.forEach((el, i) => {
                    el.style.left = (tt.clientX - canvasRect.left - drag.ox) + 'px';
                    el.style.top = (tt.clientY - canvasRect.top - drag.oy + i * layout.stackYOffsetUp) + 'px';
                });
            }
        };
        const end = (ev) => {
            if (ev.cancelable) ev.preventDefault();
            document.removeEventListener('touchmove', move);
            document.removeEventListener('touchend', end);
            if (drag && drag.moved) {
                const tt = ev.changedTouches[0];
                finishDrag({ clientX: tt.clientX, clientY: tt.clientY });
            } else if (drag) {
                const currentTime = new Date().getTime();
                const tapLength = currentTime - lastTapTime;
                const card = drag.cards[0];
                
                if (tapLength < DOUBLE_TAP_DELAY && tapLength > 0 && lastTapCardId === card.id) {
                    quickMove(card, drag.from);
                    lastTapTime = 0;
                    lastTapCardId = null;
                } else {
                    handleClick(card, drag.from);
                    lastTapTime = currentTime;
                    lastTapCardId = card.id;
                }
            }
            drag = null;
        };
        document.addEventListener('touchmove', move, {passive:false});
        document.addEventListener('touchend', end);
    }

    function finishDrag(e) {
        const { cards, from, els } = drag;
        els.forEach(el => { el.classList.remove('selected'); el.classList.remove('dragging'); });
        
        const canvas = document.getElementById('canvas');
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left - drag.ox + layout.cardW/2;
        const my = e.clientY - rect.top - drag.oy + layout.cardH/2;
        
        let dest = null;
        
        // 检查列牌区
        if (my > layout.tableauY - 20) {
            for (let i = 0; i < 10; i++) {
                if (from.type === 'cols' && from.idx === i) continue;
                const x = layout.colsXPos[i];
                if (mx >= x && mx <= x + layout.cardW) {
                    dest = {type: 'cols', idx: i}; break;
                }
            }
        }

        if (dest) {
            attemptMove(cards, from, dest, false);
        } else {
            renderContent();
        }
    }

    function handleClick(card, pos) {
        if (selection) {
            if (selection.cards.some(c => c.id === card.id)) {
                clearSelection();
                return;
            }

            const { cards: selectedCards, from: selectedFrom } = selection;

            if (pos.type === 'cols') {
                const targetCol = game.cols[pos.idx];
                
                if (targetCol.length > 0 && targetCol[targetCol.length - 1].id === card.id) {
                    let top = targetCol[targetCol.length - 1];
                    if (top.rank === selectedCards[0].rank + 1) {
                        game.move(selectedCards, selectedFrom, { type: 'cols', idx: pos.idx });
                    } else {
                        showInvalidMoveTip('rankMismatch');
                    }
                }
                clearSelection();
                return;
            }

            clearSelection();
            return;
        }
        
        if (pos.type === 'cols') {
            // 检查是否为背牌
            if (!card.faceUp) {
                showInvalidMoveTip('cannotMoveFaceDown');
                return;
            }
            
            let cards = [card];
            const col = game.cols[pos.idx];
            cards = col.slice(pos.cardIdx);
            
            // 验证牌堆合法性
            for (let i = 0; i < cards.length - 1; i++) {
                if (cards[i].suit !== cards[i+1].suit || cards[i].rank !== cards[i+1].rank + 1) {
                    showInvalidMoveTip('notInSequence');
                    return;
                }
            }
            selection = { cards, from: pos };
            cards.forEach(c => {
                const el = document.querySelector(`.card[data-id="${c.id}"]`);
                if (el) el.classList.add('selected');
            });
        }
    }

    // 处理空位点击
    document.getElementById('canvas').onclick = (e) => {
        if (e.target.closest('.card')) return;
        
        const rect = document.getElementById('canvas').getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        
        const hadSelection = !!selection;
        const selectedCards = selection ? selection.cards : null;
        const selectedFrom = selection ? selection.from : null;
        
        if (selection) {
            clearSelection();
        }
        
        // 检查是否点击了空列
        if (my > layout.tableauY - 20 && hadSelection && selectedCards) {
            for (let i = 0; i < 10; i++) {
                const x = layout.colsXPos[i];
                if (mx >= x && mx <= x + layout.cardW && game.cols[i].length === 0) {
                    attemptMove(selectedCards, selectedFrom, {type:'cols', idx:i});
                    return;
                }
            }
        }
    };

    function attemptMove(cards, from, to, animate = true) {
        let valid = false;
        let msg = null;
        
        if (to.type === 'cols') {
            const col = game.cols[to.idx];
            if (col.length === 0) {
                valid = true;
            } else {
                const top = col[col.length-1];
                if (top.rank === cards[0].rank + 1) valid = true;
                else msg = 'rankMismatch';
            }
        }

        if (valid) {
            game.move(cards, from, to, animate);
        } else if (msg) {
            showInvalidMoveTip(msg);
            renderContent();
        } else {
            renderContent();
        }
    }

    function quickMove(card, pos) {
        clearSelection();
        
        // 尝试找到最佳目标位置
        const col = game.cols[pos.idx];
        const cards = col.slice(pos.cardIdx);
        
        // 验证牌堆合法性
        for (let i = 0; i < cards.length - 1; i++) {
            if (cards[i].suit !== cards[i+1].suit || cards[i].rank !== cards[i+1].rank + 1) return;
        }
        
        // 寻找最佳目标
        let bestDest = null;
        let bestScore = -1;
        
        for (let i = 0; i < 10; i++) {
            if (pos.idx === i) continue;
            
            const targetCol = game.cols[i];
            if (targetCol.length === 0) {
                if (bestScore < 10) {
                    bestDest = { type: 'cols', idx: i };
                    bestScore = 10;
                }
            } else {
                const top = targetCol[targetCol.length - 1];
                if (top.rank === card.rank + 1) {
                    let score = 50;
                    if (top.suit === card.suit) score += 30;
                    if (score > bestScore) {
                        bestDest = { type: 'cols', idx: i };
                        bestScore = score;
                    }
                }
            }
        }
        
        if (bestDest) {
            attemptMove(cards, pos, bestDest);
        }
    }

    // --- Helpers ---
    function updateStatusBar() {
        document.getElementById('score-info').textContent = `${t('status.score')}: ${game.score}`;
        const timeEl = document.getElementById('time-info');
        timeEl.style.display = '';
        timeEl.textContent = `${t('status.moves')}: ${game.moves}`;
        document.getElementById('undo-btn').disabled = game.history.length === 0 || game.isWon;
        document.getElementById('hint-btn').disabled = game.isWon;
    }

    function showInvalidMoveTip(messageKey) {
        soundManager.play('illegalmove');
        
        if (invalidTipElement) {
            invalidTipElement.remove();
        }
        if (invalidTipTimeout) {
            clearTimeout(invalidTipTimeout);
        }

        const tip = document.createElement('div');
        tip.className = 'invalid-move-tip';
        tip.innerHTML = `<span class="tip-icon">⚠</span><span class="tip-text">${t('invalidMove.' + messageKey)}</span>`;
        
        const bottomBar = document.querySelector('.bottom-controls');
        bottomBar.insertAdjacentElement('beforebegin', tip);
        
        invalidTipElement = tip;
        
        requestAnimationFrame(() => {
            tip.classList.add('visible');
        });
        
        invalidTipTimeout = setTimeout(() => {
            hideInvalidMoveTip();
        }, 3000);

        invalidTipLock = true;
        setTimeout(() => { invalidTipLock = false; }, 100);
    }

    function hideInvalidMoveTip() {
        if (invalidTipElement) {
            invalidTipElement.classList.remove('visible');
            setTimeout(() => { if (invalidTipElement) { invalidTipElement.remove(); invalidTipElement = null; } }, 200);
        }
        if (invalidTipTimeout) { clearTimeout(invalidTipTimeout); invalidTipTimeout = null; }
    }
    
    function clearSelection() {
        if (selection) {
            document.querySelectorAll('.selected').forEach(e=>e.classList.remove('selected'));
            selection = null;
        }
    }
    
    function clearHint() {
        document.querySelectorAll('.hint-glow').forEach(e=>e.classList.remove('hint-glow'));
        document.querySelectorAll('.col-hint-box').forEach(e=>e.remove());
        currentHints = [];
        currentHintIndex = 0;
    }

    // --- Dialogs ---
    function showMessageBox(opts) {
        const ov = document.getElementById('msgbox-overlay');
        ov.style.display = 'block';
        const msgBoxWindow = ov.querySelector('.msgbox-window');
        msgBoxWindow.classList.remove('compact-mode');
        
        const titleEl = document.querySelector('#msgbox-overlay .title-bar .title span');
        if (titleEl) titleEl.textContent = opts.title || t('title');

        const iconEl = document.getElementById('msgbox-icon');
        const hasNoIcon = opts.icon === false;
        msgBoxWindow.classList.toggle('no-icon', hasNoIcon);
        iconEl.style.display = hasNoIcon ? 'none' : 'block';

        const textEl = document.getElementById('msgbox-text');
        textEl.innerHTML = opts.message;
        
        if (opts.checkbox && opts.checkbox.text) {
            textEl.innerHTML += `<div style="margin-top: 10px;"><label style="cursor: pointer; display: flex; align-items: center;"><input type="checkbox" id="msgbox-checkbox" style="margin: 0 6px 0 0;"><span>${opts.checkbox.text}</span></label></div>`;
        }

        const btns = document.getElementById('msgbox-buttons');
        btns.innerHTML = '';

        const getResult = (val) => {
            const cb = document.getElementById('msgbox-checkbox');
            return { confirmed: val, checkboxChecked: cb ? cb.checked : false };
        };

        if (opts.buttons === 'yes-no') {
            const y = document.createElement('button'); y.className='msgbox-btn'; y.textContent=t('yes');
            y.onclick=()=>{ov.style.display='none'; if(opts.callback) opts.callback(getResult(true));};
            const n = document.createElement('button'); n.className='msgbox-btn'; n.textContent=t('no');
            n.onclick=()=>{ov.style.display='none'; if(opts.callback) opts.callback(getResult(false));};
            btns.append(y, n);
        } else if (opts.buttons === 'ok-cancel') {
            const ok = document.createElement('button'); ok.className='msgbox-btn'; ok.textContent=t('ok');
            ok.onclick=()=>{ov.style.display='none'; if(opts.callback) opts.callback(getResult(true));};
            const cancel = document.createElement('button'); cancel.className='msgbox-btn'; cancel.textContent=t('cancel');
            cancel.onclick=()=>{ov.style.display='none'; if(opts.callback) opts.callback(getResult(false));};
            btns.append(ok, cancel);
        } else {
            const o = document.createElement('button'); o.className='msgbox-btn'; o.textContent=t('ok');
            o.onclick=()=>{ov.style.display='none'; if(opts.callback) opts.callback(getResult(true));};
            btns.append(o);
        }
        document.getElementById('msgbox-close').onclick=()=>{ov.style.display='none'; if(opts.callback) opts.callback(getResult(false));};
    }

    function saveGameOnExit() {
        if (game.isWon || !game.hasMoved) return;
        saveGameState();
    }
    window.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            saveGameOnExit();
        }
    });
    window.addEventListener('beforeunload', saveGameOnExit);

    function newRandomGame(force) {
        const _start = () => startNewGame(Math.floor(Math.random() * 1000000) + 1);
        if (!force && game.hasMoved && !game.isWon) {
            showMessageBox({
                title: t('newGameTitle'),
                message: t('confirmNewGameMessage'), 
                buttons: 'yes-no',
                checkbox: { text: t('replayCurrentGame') },
                callback: (r)=>{ 
                    if(r.confirmed) {
                        if (r.checkboxChecked) startNewGame(game.seed);
                        else _start();
                    }
                }
            });
        } else {
            _start();
        }
    }

    let isAnimating = false;

    async function animateDeal() {
        if (isAnimating) return;
        isAnimating = true;

        const canvas = document.getElementById('canvas');
        const rect = canvas.getBoundingClientRect();
        
        const startX = (window.innerWidth / 2) - (layout.cardW / 2) - rect.left;
        const startY = window.innerHeight - rect.top - layout.cardH - 40;

        const dealingOrder = [];
        const allCards = document.querySelectorAll('.card');
        
        allCards.forEach(el => {
            dealingOrder.push({ 
                el, 
                targetLeft: el.style.left, 
                targetTop: el.style.top 
            });
        });

        document.body.style.pointerEvents = 'none';

        dealingOrder.forEach(({ el }, i) => {
            el.style.transition = 'none';
            el.style.left = `${startX}px`;
            el.style.top = `${startY}px`;
            el.style.zIndex = 100 + i;
        });

        canvas.offsetHeight;

        const delay = 15;
        const duration = 150;
        
        const promises = dealingOrder.map((item, i) => {
            return new Promise(resolve => {
                setTimeout(() => {
                    item.el.style.transition = `left ${duration}ms ease-out, top ${duration}ms ease-out`;
                    item.el.style.left = item.targetLeft;
                    item.el.style.top = item.targetTop;
                    
                    setTimeout(() => {
                        item.el.style.zIndex = ''; 
                        resolve();
                    }, duration);
                }, i * delay);
            });
        });

        await Promise.all(promises);
        
        // 停止发牌音效
        soundManager.stop('carddeal');
        
        isAnimating = false;
        document.body.style.pointerEvents = '';
    }

    function startNewGame(seed) {
        checkAbandonment();
        game.reset(seed);
        startGameTimer();
        saveGameState();
        updateAndRender();
        soundManager.play('carddeal');
        animateDeal();
    }
    function saveGameState() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            seed: game.seed,
            stock: game.stock,
            complete: game.complete,
            completedSuits: game.completedSuits,
            cols: game.cols,
            history: game.history,
            score: game.score,
            time: game.time,
            moves: game.moves,
            isWon: game.isWon,
            hasMoved: game.hasMoved
        }));
    }
    function loadGame() {
        updateUIText();
        const s = localStorage.getItem(STORAGE_KEY);
        if (s) {
            try {
                const st = JSON.parse(s);
                if (!st.isWon) {
                    Object.assign(game, st);
                    updateAndRender();
                    startGameTimer();
                    return;
                }
            } catch(e){}
        }
        newRandomGame(true);
    }
    function updateAndRender() {
        calculateLayout();
        renderContent();
    }

    function showAbout() {
        const about = t('about');
        const emailLink = `<a href="mailto:${about.email}?subject=[xjspid]: Inquiry" target="_blank" style="color: #0000EE;">${about.email}</a>`;
        const message = `${about.header}\n\n${about.version}\n${emailLink}`;
        showMessageBox({ title: about.title, message: message.replace(/\n/g, '<br>'), buttons: 'ok' });
    }

    function handleGlobalInteraction(e) {
        const targetId = e.target.id;
        const targetClosest = e.target.closest ? e.target.closest('#hint-btn') : null;
        
        if (invalidTipElement && !invalidTipLock && !(e.target instanceof Element && e.target.closest('.invalid-move-tip'))) {
            if (e.type === 'mousedown' && e.button === 2) {
            } else {
                hideInvalidMoveTip();
            }
        }
        if (currentHints.length === 0) return;
        
        const isHintBtn = targetId === 'hint-btn' || targetClosest;
        const isUndoBtn = targetId === 'undo-btn' || e.target.closest('#undo-btn');
        
        if (isHintBtn || isUndoBtn) {
            return;
        }
        clearHint();
    }
    window.addEventListener('mousedown', handleGlobalInteraction);
    window.addEventListener('touchstart', handleGlobalInteraction, { passive: true });

    window.oncontextmenu = (e) => e.preventDefault();
    
    const handleResize = () => {
        clearTimeout(window.resizeTimer);
        window.resizeTimer = setTimeout(updateAndRender, 300);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    document.getElementById('new-game-btn').onclick = () => { clearHint(); newRandomGame(); };
    document.getElementById('undo-btn').onclick = () => { 
        clearHint(); 
        game.undo(); 
        game.score = Math.max(0, game.score - 1); // 撤销扣1分
        updateStatusBar();
        saveGameState();
        soundManager.play('undo'); 
    };
    document.getElementById('aboutLink').onclick = (e) => { e.preventDefault(); clearHint(); showAbout(); };
    // 标题栏 X 按钮：统一"返回/关闭"语义（游戏进行中时先确认）
    document.getElementById('window-close').onclick = () => {
        clearHint();
        if (game.hasMoved && !game.isWon) {
            showMessageBox({
                message: t(isFromGamesHub() ? 'confirmReturn' : 'confirmExit'),
                type: 'question',
                buttons: 'yes-no',
                callback: (result) => { if (result.confirmed) closePage(); }
            });
        } else {
            closePage();
        }
    };

    // 标题栏图标：打开设置对话框
    settingsEl.icon.addEventListener('click', () => { clearHint(); showSettings(); });
    settingsEl.closeBtn.addEventListener('click', hideSettings);
    settingsEl.okBtn.addEventListener('click', hideSettings);
    settingsOverlay.addEventListener('click', (e) => { if (e.target === settingsOverlay) hideSettings(); });
    settingsEl.langBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const lang = btn.dataset.lang;
            if (lang !== currentLang) setLanguage(lang);
            updateSettingsUI();
        });
    });
    settingsEl.soundBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const enable = btn.dataset.sound === 'on';
            if (enable !== soundManager.enabled) soundManager.toggle();
            updateSettingsUI();
        });
    });

    document.getElementById('hint-btn').onclick = () => {
        if (currentHints.length === 0) {
            currentHints = game.getHints();
        }
        if (currentHints.length > 0) {
            soundManager.play('hintshown');
            document.querySelectorAll('.hint-glow').forEach(e=>e.classList.remove('hint-glow'));
            document.querySelectorAll('.col-hint-box').forEach(e=>e.remove());
            
            const h = currentHints[currentHintIndex];
            currentHintIndex = (currentHintIndex + 1) % currentHints.length;

            if (h.src.type === 'stock') {
                if (game.stock.length === 0) {
                    let el = document.querySelector('#stock-group .slot');
                    if (el) el.classList.add('hint-glow');
                } else {
                    let el = document.querySelector('.card.back');
                    if (el) el.classList.add('hint-glow');
                }
                return;
            }

            if (h.src.type === 'cols') {
                let col = game.cols[h.src.idx];
                if (col && h.src.cardIdx !== undefined) {
                    for (let i = h.src.cardIdx; i < col.length; i++) {
                        let el = document.querySelector(`.card[data-id="${col[i].id}"]`);
                        if (el) el.classList.add('hint-glow');
                    }
                }
            }
            
            if (h.dest && h.dest.type === 'cols') {
                if (game.cols[h.dest.idx].length > 0) {
                    let top = game.cols[h.dest.idx][game.cols[h.dest.idx].length-1];
                    let el = document.querySelector(`.card[data-id="${top.id}"]`);
                    if (el) el.classList.add('hint-glow');
                } else {
                    const x = layout.colsXPos[h.dest.idx];
                    const y = layout.tableauY;
                    const hintBox = document.createElement('div');
                    hintBox.className = 'col-hint-box';
                    hintBox.style.left = x + 'px';
                    hintBox.style.top = y + 'px';
                    hintBox.style.width = layout.cardW + 'px';
                    hintBox.style.height = layout.cardH + 'px';
                    document.getElementById('canvas').appendChild(hintBox);
                }
            }
        }
    };

    function showStats() {
        const overlay = document.getElementById('msgbox-overlay');
        const titleEl = document.querySelector('#msgbox-overlay .title-bar .title span');
        const textEl = document.getElementById('msgbox-text');
        const btnsEl = document.getElementById('msgbox-buttons');
        const iconEl = document.getElementById('msgbox-icon');
        const closeBtn = document.getElementById('msgbox-close');

        document.querySelector('.msgbox-window').classList.add('compact-mode');

        titleEl.textContent = t('stats.title');
        iconEl.style.display = 'none';

        // 创建标签页结构
        const msg = `
            <div style="display: flex; flex-direction: column; height: 100%;">
                <div style="display: flex; border-bottom: 1px solid #ccc; margin-bottom: 8px;">
                    <button class="stats-tab" data-suit="suit1" style="flex: 1; padding: 8px; border: none; background: #e0e0e0; cursor: pointer; border-radius: 4px 4px 0 0;">
                        ${t('options.suit1Short')}
                    </button>
                    <button class="stats-tab" data-suit="suit2" style="flex: 1; padding: 8px; border: none; background: #e0e0e0; cursor: pointer; border-radius: 4px 4px 0 0;">
                        ${t('options.suit2Short')}
                    </button>
                    <button class="stats-tab" data-suit="suit4" style="flex: 1; padding: 8px; border: none; background: #e0e0e0; cursor: pointer; border-radius: 4px 4px 0 0;">
                        ${t('options.suit4Short')}
                    </button>
                </div>
                <div id="stats-content" style="flex: 1; overflow-y: auto;"></div>
            </div>
        `;

        textEl.innerHTML = msg;

        // 显示当前难度统计的函数
        function showSuitStats(suitKey) {
            const stats = gameStats[suitKey];
            const winRate = stats.played > 0 ? ((stats.won / stats.played) * 100).toFixed(1) : 0;
            const currentStreak = stats.winStreak;
            
            let streakText = '0';
            if (currentStreak > 0) {
                streakText = `${currentStreak} ${t('stats.winStreakTag')}`;
            } else if (currentStreak < 0) {
                streakText = `${Math.abs(currentStreak)} ${t('stats.loseStreakTag')}`;
            }
            
            const content = `
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; text-align: left; font-size: 14px;">
                    <div>${t('stats.played')}:</div><div style="text-align:right; font-weight:bold;">${stats.played}</div>
                    <div>${t('stats.won')}:</div><div style="text-align:right; font-weight:bold;">${stats.won}</div>
                    <div>${t('stats.rate')}:</div><div style="text-align:right; font-weight:bold;">${winRate}%</div>
                    <div style="grid-column: span 2; height: 1px; background: #ccc; margin: 3px 0;"></div>
                    <div>${t('stats.maxWin')}:</div><div style="text-align:right; font-weight:bold;">${stats.maxWinStreak}</div>
                    <div>${t('stats.maxLose')}:</div><div style="text-align:right; font-weight:bold;">${stats.maxLoseStreak}</div>
                    <div>${t('stats.current')}:</div><div style="text-align:right; font-weight:bold; color: ${currentStreak > 0 ? 'green' : (currentStreak < 0 ? 'red' : 'black')}">${streakText}</div>
                </div>
                <div style="height: 1px; background: #ccc; margin: 8px 0;"></div>
                <div style="font-size: 14px; text-align: left; font-weight: bold; margin-bottom: 4px;">${t('stats.highScores')}</div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; text-align: left; font-size: 14px;">
                    ${(stats.highScores || []).map(hs => `<div>${hs.score}</div><div style="text-align:right;">${hs.date}</div>`).join('')}
                    ${Array(Math.max(0, 3 - (stats.highScores || []).length)).fill('<div>-</div><div style="text-align:right;">-</div>').join('')}
                </div>
            `;
            
            document.getElementById('stats-content').innerHTML = content;
        }

        // 标签页切换事件
        document.querySelectorAll('.stats-tab').forEach(tab => {
            tab.onclick = () => {
                document.querySelectorAll('.stats-tab').forEach(t => {
                    t.style.background = '#e0e0e0';
                });
                tab.style.background = '#ece9d8';
                showSuitStats(tab.dataset.suit);
            };
        });

        // 默认显示当前难度的统计
        const currentSuit = `suit${gameSettings.suitCount}`;
        showSuitStats(currentSuit);
        
        // 设置当前标签为激活状态
        document.querySelector(`.stats-tab[data-suit="${currentSuit}"]`).style.background = '#ece9d8';

        btnsEl.innerHTML = `<button class="msgbox-btn">${t('close')}</button><button class="msgbox-btn">${t('stats.reset')}</button>`;
        btnsEl.children[0].onclick = () => { overlay.style.display = 'none'; };
        btnsEl.children[1].onclick = () => { 
            if (confirm(t('stats.confirmReset'))) { 
                gameStats = { 
                    suit1: { played: 0, won: 0, winStreak: 0, maxWinStreak: 0, maxLoseStreak: 0, highScores: [] }, 
                    suit2: { played: 0, won: 0, winStreak: 0, maxWinStreak: 0, maxLoseStreak: 0, highScores: [] }, 
                    suit4: { played: 0, won: 0, winStreak: 0, maxWinStreak: 0, maxLoseStreak: 0, highScores: [] } 
                }; 
                saveStats(); 
                showStats(); 
            } 
        };
        closeBtn.onclick = () => { overlay.style.display = 'none'; };
        overlay.style.display = 'block';
    }
    document.getElementById('stats-btn').onclick = () => { clearHint(); showStats(); };
    
    // Options
    document.getElementById('options-btn').onclick = () => {
        clearHint();
        const message = `
            <fieldset style="border: 1px solid #808080; padding: 6px 10px; margin: 0; font-size: 14px;">
                <legend style="margin-left: 4px; padding: 0 2px;">${t('options.difficulty')}</legend>
                <label style="display: block; cursor:pointer; margin-bottom: 4px;"><input type="radio" name="suit-count" value="1" ${gameSettings.suitCount === 1 ? 'checked' : ''}> ${t('options.suit1')}</label>
                <label style="display: block; cursor:pointer; margin-bottom: 4px;"><input type="radio" name="suit-count" value="2" ${gameSettings.suitCount === 2 ? 'checked' : ''}> ${t('options.suit2')}</label>
                <label style="display: block; cursor:pointer;"><input type="radio" name="suit-count" value="4" ${gameSettings.suitCount === 4 ? 'checked' : ''}> ${t('options.suit4')}</label>
            </fieldset>
        `;

        showMessageBox({
            title: t('options.title'),
            message: message,
            icon: false,
            buttons: 'ok-cancel',
            callback: (result) => {
                if (result.confirmed) {
                    const newSuitCount = parseInt(document.querySelector('input[name="suit-count"]:checked').value);

                    const suitChanged = newSuitCount !== gameSettings.suitCount;

                    if (suitChanged && game.hasMoved && !game.isWon) {
                        showMessageBox({
                            message: t('options.newGameConfirm'), buttons: 'yes-no',
                            callback: (r) => { if (r.confirmed) { gameSettings.suitCount = newSuitCount; saveSettings(); newRandomGame(true); } }
                        });
                    } else if (suitChanged) {
                        gameSettings.suitCount = newSuitCount;
                        saveSettings();
                        newRandomGame(true);
                    }
                }
            }
        });

        document.querySelector('#msgbox-overlay .msgbox-window').classList.add('compact-mode');
    };
    
    // 胜利处理
    function handleGameWin() {
        // 无胜利奖励分
        
        // 判断是否为当前难度的新高分
        const suitKey = `suit${gameSettings.suitCount}`;
        const stats = gameStats[suitKey];
        const currentHighScores = stats.highScores || [];
        const isNewHighScore = currentHighScores.length === 0 || game.score > currentHighScores[0].score;
        
        updateStatsOnWin();
        stopGameTimer();
        updateStatusBar();
        
        // 播放胜利音效
        const winSound = soundManager.sounds.win;
        if (soundManager.enabled && winSound) {
            winSound.currentTime = 0;
            winSound.play().catch(e => {});
        }
        
        const formatTime = (seconds) => {
            const h = Math.floor(seconds / 3600);
            const m = Math.floor((seconds % 3600) / 60);
            const s = seconds % 60;
            return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        };
        
        let message = t('winMessage') + '\n\n';
        message += `${t('winTime')}： ${formatTime(game.time)}\n`;
        message += `${t('winScore')}： ${game.score}`;
        if (isNewHighScore) {
            message += `  (${t('winNewHighScore')})`;
        }
        message += '\n\n' + t('winPlayAgain');
        
        document.querySelectorAll('.card').forEach(c => c.style.display = 'none');
        
        const stopAnim = victoryAnimation();
        showMessageBox({
            title: t('winTitle'),
            message: message, buttons: 'yes-no',
            callback: (r) => { 
                // 停止胜利音效
                if (winSound) {
                    winSound.pause();
                    winSound.currentTime = 0;
                }
                stopAnim();
                if(r.confirmed) newRandomGame(true); 
            }
        });
    }
    
    function victoryAnimation() {
        let animFrameId;
        const vCanvas = document.getElementById('victory-canvas');
        const ctx = vCanvas.getContext('2d');
        vCanvas.style.display = 'block';
        
        const resizeCanvas = () => {
            vCanvas.width = window.innerWidth;
            vCanvas.height = window.innerHeight;
        };
        resizeCanvas();

        const cards = [];
        const completeSlotsEls = document.getElementById('complete-group').children;

        // 获取难度设置的花色
        const suitCount = gameSettings.suitCount;
        const suitsToUse = suitCount === 1 ? ['spades'] :
                          suitCount === 2 ? ['spades', 'hearts'] :
                          SUITS;

        // 为8个收牌区创建13张牌,共104张
        for (let r = 13; r >= 1; r--) {
            for (let s = 0; s < 8; s++) {
                const rect = completeSlotsEls[s].getBoundingClientRect();
                const suitIndex = s % suitCount;
                const suit = suitsToUse[suitIndex];
                const isRed = suit === 'hearts' || suit === 'diamonds';

                cards.push({
                    rank: r === 1 ? 'A' : r === 11 ? 'J' : r === 12 ? 'Q' : r === 13 ? 'K' : r,
                    suit: SYMBOLS[suit],
                    isRed: isRed,
                    x: rect.left,
                    y: rect.top,
                    vx: (Math.random() - 0.5) * 10,
                    vy: Math.random() * -10,
                    active: false,
                    resting: false
                });
            }
        }

        let currentCardIndex = 0;
        const gravity = 0.8;
        const bounce = -0.7;

        function drawCard(c) {
            ctx.fillStyle = 'white';
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(c.x, c.y, layout.cardW, layout.cardH, 4);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = c.isRed ? '#ff0000' : '#000000';
            
            let fontSize = Math.max(10, Math.floor(layout.stackYOffsetUp * 0.90));
            const paddingX = (window.innerWidth <= 600 || window.innerHeight <= 500) ? 4 : 8;
            if (fontSize * 2.2 > layout.cardW - paddingX) {
                fontSize = Math.floor((layout.cardW - paddingX) / 2.2);
            }

            ctx.font = `bold ${fontSize}px "Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(c.rank, c.x + 4, c.y + 2);

            ctx.font = `${fontSize * 0.9}px "Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif`;
            ctx.textAlign = 'right';
            ctx.fillText(c.suit, c.x + layout.cardW - 4, c.y + 4);

            const bigSuitSize = Math.max(20, Math.floor(layout.cardW * 0.9));
            ctx.font = `${bigSuitSize}px "Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';
            ctx.globalAlpha = 0.8;
            ctx.fillText(c.suit, c.x + layout.cardW / 2, c.y + layout.cardH - 5);
            ctx.globalAlpha = 1.0;
        }

        function animate() {
            if (vCanvas.width !== window.innerWidth || vCanvas.height !== window.innerHeight) {
                resizeCanvas();
            }

            if (currentCardIndex < cards.length && Math.random() > 0.6) {
                cards[currentCardIndex].active = true;
                currentCardIndex++;
            }

            ctx.clearRect(0, 0, vCanvas.width, vCanvas.height);
            const floorY = vCanvas.height

            // 绘制静止在收牌区的牌 (从底层的A绘制到顶层的K,确保遮挡关系正确)
            for (let i = cards.length - 1; i >= 0; i--) {
                if (!cards[i].active) {
                    drawCard(cards[i]);
                }
            }

            cards.forEach(c => {
                if (!c.active) return;
                drawCard(c);
                c.x += c.vx;
                
                if (c.resting) {
                    if (c.y + layout.cardH < floorY - 2) c.resting = false;
                }
                
                if (!c.resting) {
                    c.vy += gravity;
                    c.y += c.vy;
                }

                if (c.y + layout.cardH > floorY) {
                    c.y = floorY - layout.cardH;
                    c.vy *= bounce;
                    
                    if (Math.abs(c.vy) < gravity * 3) {
                        c.resting = true;
                        c.vy = 0;
                    }
                }
                if (c.x < 0 || c.x + layout.cardW > vCanvas.width) {
                    c.vx *= -1;
                }
            });

            animFrameId = requestAnimationFrame(animate);
        }
        animate();

        return () => {
            if (animFrameId) cancelAnimationFrame(animFrameId);
            vCanvas.style.display = 'none';
            document.querySelectorAll('.card').forEach(c => c.style.display = '');
        };
    }

    function stopGameTimer() {
        if (gameTimer) clearInterval(gameTimer);
        gameTimer = null;
    }

    function startGameTimer() {
        stopGameTimer();
        gameTimer = setInterval(() => {
            if (!game.isWon && game.hasMoved) {
                game.time++;
                if (game.time > 10 && game.time % 10 === 0) {
                    game.score = Math.max(0, game.score - 2);
                }
                updateStatusBar();
            }
        }, 1000);
    }

    // 初始化
    loadGame();

})();
