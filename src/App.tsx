import { useState, useEffect, useCallback, useRef } from 'react';

// ============ Types ============
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type Position = { x: number; y: number };
type Difficulty = 'easy' | 'medium' | 'hard';
type GameState = 'idle' | 'playing' | 'paused' | 'gameover';

// ============ Constants ============
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;

const SPEED_MAP: Record<Difficulty, number> = {
  easy: 150,
  medium: 100,
  hard: 60,
};

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: '简单',
  medium: '中等',
  hard: '困难',
};

// ============ Helper Functions ============
function getRandomPosition(snake: Position[]): Position {
  let pos: Position;
  do {
    pos = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  return pos;
}

function getInitialSnake(): Position[] {
  const mid = Math.floor(GRID_SIZE / 2);
  return [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
}

// ============ Main Component ============
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [snake, setSnake] = useState<Position[]>(getInitialSnake());
  const [food, setFood] = useState<Position>(() => getRandomPosition(getInitialSnake()));
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [gameState, setGameState] = useState<GameState>('idle');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('snake-high-score');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [showDifficultyMenu, setShowDifficultyMenu] = useState(false);

  // Refs for game loop access
  const directionRef = useRef<Direction>('RIGHT');
  const snakeRef = useRef<Position[]>(getInitialSnake());
  const foodRef = useRef<Position>(food);
  const scoreRef = useRef(0);
  const gameStateRef = useRef<GameState>('idle');

  // Sync refs
  useEffect(() => { directionRef.current = direction; }, [direction]);
  useEffect(() => { snakeRef.current = snake; }, [snake]);
  useEffect(() => { foodRef.current = food; }, [food]);
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  // ============ Drawing ============
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw grid lines (subtle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
      ctx.stroke();
    }

    // Draw food with glow effect
    const foodX = foodRef.current.x * CELL_SIZE;
    const foodY = foodRef.current.y * CELL_SIZE;
    
    // Glow
    ctx.shadowColor = '#ff6b6b';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.arc(
      foodX + CELL_SIZE / 2,
      foodY + CELL_SIZE / 2,
      CELL_SIZE / 2 - 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw snake
    const currentSnake = snakeRef.current;
    currentSnake.forEach((segment, index) => {
      const x = segment.x * CELL_SIZE;
      const y = segment.y * CELL_SIZE;
      const radius = 4;

      if (index === 0) {
        // Head with glow
        ctx.shadowColor = '#4ecdc4';
        ctx.shadowBlur = 10;
        const gradient = ctx.createLinearGradient(x, y, x + CELL_SIZE, y + CELL_SIZE);
        gradient.addColorStop(0, '#4ecdc4');
        gradient.addColorStop(1, '#44a08d');
        ctx.fillStyle = gradient;
      } else {
        ctx.shadowBlur = 0;
        const opacity = 1 - (index / currentSnake.length) * 0.4;
        ctx.fillStyle = `rgba(78, 205, 196, ${opacity})`;
      }

      // Rounded rectangle
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + CELL_SIZE - radius, y);
      ctx.quadraticCurveTo(x + CELL_SIZE, y, x + CELL_SIZE, y + radius);
      ctx.lineTo(x + CELL_SIZE, y + CELL_SIZE - radius);
      ctx.quadraticCurveTo(x + CELL_SIZE, y + CELL_SIZE, x + CELL_SIZE - radius, y + CELL_SIZE);
      ctx.lineTo(x + radius, y + CELL_SIZE);
      ctx.quadraticCurveTo(x, y + CELL_SIZE, x, y + CELL_SIZE - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
      ctx.fill();
    });

    ctx.shadowBlur = 0;

    // Draw eyes on head
    if (currentSnake.length > 0) {
      const head = currentSnake[0];
      const headX = head.x * CELL_SIZE;
      const headY = head.y * CELL_SIZE;
      ctx.fillStyle = '#1a1a2e';
      
      const dir = directionRef.current;
      let eye1x: number, eye1y: number, eye2x: number, eye2y: number;
      
      if (dir === 'RIGHT') {
        eye1x = headX + 14; eye1y = headY + 5;
        eye2x = headX + 14; eye2y = headY + 13;
      } else if (dir === 'LEFT') {
        eye1x = headX + 5; eye1y = headY + 5;
        eye2x = headX + 5; eye2y = headY + 13;
      } else if (dir === 'UP') {
        eye1x = headX + 5; eye1y = headY + 5;
        eye2x = headX + 13; eye2y = headY + 5;
      } else {
        eye1x = headX + 5; eye1y = headY + 14;
        eye2x = headX + 13; eye2y = headY + 14;
      }
      
      ctx.beginPath();
      ctx.arc(eye1x, eye1y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(eye2x, eye2y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  // ============ Game Logic ============
  const moveSnake = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;

    const currentSnake = [...snakeRef.current];
    const head = { ...currentSnake[0] };
    const dir = directionRef.current;

    switch (dir) {
      case 'UP': head.y -= 1; break;
      case 'DOWN': head.y += 1; break;
      case 'LEFT': head.x -= 1; break;
      case 'RIGHT': head.x += 1; break;
    }

    // Wall collision
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      setGameState('gameover');
      return;
    }

    // Self collision
    if (currentSnake.some(s => s.x === head.x && s.y === head.y)) {
      setGameState('gameover');
      return;
    }

    const newSnake = [head, ...currentSnake];

    // Food collision
    if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
      const newScore = scoreRef.current + 10;
      setScore(newScore);
      if (newScore > highScore) {
        setHighScore(newScore);
        localStorage.setItem('snake-high-score', newScore.toString());
      }
      setFood(getRandomPosition(newSnake));
    } else {
      newSnake.pop();
    }

    setSnake(newSnake);
  }, [highScore]);

  // ============ Game Loop ============
  useEffect(() => {
    if (gameState === 'playing') {
      const speed = SPEED_MAP[difficulty];
      const interval = setInterval(() => {
        moveSnake();
      }, speed);
      gameLoopRef.current = interval as unknown as number;
      return () => clearInterval(interval);
    } else {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    }
  }, [gameState, difficulty, moveSnake]);

  // ============ Render Loop ============
  useEffect(() => {
    let animFrame: number;
    const render = () => {
      draw();
      animFrame = requestAnimationFrame(render);
    };
    animFrame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animFrame);
  }, [draw]);

  // ============ Controls ============
  const changeDirection = useCallback((newDir: Direction) => {
    const current = directionRef.current;
    const opposites: Record<Direction, Direction> = {
      UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT'
    };
    if (newDir !== opposites[current]) {
      setDirection(newDir);
    }
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current === 'idle' || gameStateRef.current === 'gameover') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          startGame();
          return;
        }
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          changeDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          changeDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          changeDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          changeDirection('RIGHT');
          break;
        case ' ':
        case 'Escape':
          e.preventDefault();
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [changeDirection]);

  // Touch controls
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    const minSwipe = 30;

    if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      changeDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      changeDirection(dy > 0 ? 'DOWN' : 'UP');
    }
    touchStartRef.current = null;
  }, [changeDirection]);

  // ============ Game Actions ============
  const startGame = useCallback(() => {
    const initialSnake = getInitialSnake();
    setSnake(initialSnake);
    setFood(getRandomPosition(initialSnake));
    setDirection('RIGHT');
    setScore(0);
    setGameState('playing');
  }, []);

  const togglePause = useCallback(() => {
    if (gameState === 'playing') {
      setGameState('paused');
    } else if (gameState === 'paused') {
      setGameState('playing');
    }
  }, [gameState]);

  const resetGame = useCallback(() => {
    const initialSnake = getInitialSnake();
    setSnake(initialSnake);
    setFood(getRandomPosition(initialSnake));
    setDirection('RIGHT');
    setScore(0);
    setGameState('idle');
  }, []);

  // ============ Render ============
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0c29] via-[#1a1a3e] to-[#24243e] flex flex-col items-center justify-center p-4 select-none">
      {/* Title */}
      <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#4ecdc4] to-[#44a08d] mb-4 tracking-wider">
        🐍 贪吃蛇
      </h1>

      {/* Score Board */}
      <div className="flex gap-6 mb-4">
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl px-5 py-2 text-center">
          <div className="text-xs text-gray-400 uppercase tracking-wide">分数</div>
          <div className="text-2xl font-bold text-[#4ecdc4]">{score}</div>
        </div>
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl px-5 py-2 text-center">
          <div className="text-xs text-gray-400 uppercase tracking-wide">最高分</div>
          <div className="text-2xl font-bold text-[#ffd93d]">{highScore}</div>
        </div>
      </div>

      {/* Game Canvas */}
      <div 
        className="relative rounded-2xl overflow-hidden shadow-2xl shadow-[#4ecdc4]/10 border border-white/10"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="block max-w-full h-auto"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Overlay States */}
        {gameState === 'idle' && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
            <div className="text-5xl mb-2 animate-bounce">🐍</div>
            <button
              onClick={startGame}
              className="px-8 py-3 bg-gradient-to-r from-[#4ecdc4] to-[#44a08d] text-white font-bold rounded-full text-lg shadow-lg shadow-[#4ecdc4]/30 hover:scale-105 transition-transform active:scale-95"
            >
              开始游戏
            </button>
            <p className="text-gray-400 text-sm">按空格键或点击开始</p>
          </div>
        )}

        {gameState === 'paused' && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
            <div className="text-4xl">⏸️</div>
            <p className="text-white text-xl font-bold">游戏暂停</p>
            <button
              onClick={togglePause}
              className="px-8 py-3 bg-gradient-to-r from-[#4ecdc4] to-[#44a08d] text-white font-bold rounded-full shadow-lg shadow-[#4ecdc4]/30 hover:scale-105 transition-transform active:scale-95"
            >
              继续游戏
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
            <div className="text-4xl">💀</div>
            <p className="text-white text-2xl font-bold">游戏结束</p>
            <p className="text-[#4ecdc4] text-lg">得分: {score}</p>
            {score >= highScore && score > 0 && (
              <p className="text-[#ffd93d] text-sm animate-pulse">🎉 新纪录！</p>
            )}
            <button
              onClick={startGame}
              className="px-8 py-3 bg-gradient-to-r from-[#4ecdc4] to-[#44a08d] text-white font-bold rounded-full shadow-lg shadow-[#4ecdc4]/30 hover:scale-105 transition-transform active:scale-95 mt-2"
            >
              再来一局
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
        {/* Difficulty Selector */}
        <div className="relative">
          <button
            onClick={() => setShowDifficultyMenu(!showDifficultyMenu)}
            disabled={gameState === 'playing'}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-gray-300 text-sm hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            难度: {DIFFICULTY_LABELS[difficulty]}
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {showDifficultyMenu && (
            <div className="absolute bottom-full mb-2 left-0 bg-[#1a1a3e] border border-white/10 rounded-lg overflow-hidden shadow-xl z-10 min-w-[120px]">
              {(Object.keys(SPEED_MAP) as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => { setDifficulty(d); setShowDifficultyMenu(false); }}
                  className={`block w-full px-4 py-2 text-sm text-left hover:bg-white/10 transition-colors ${
                    difficulty === d ? 'text-[#4ecdc4] bg-white/5' : 'text-gray-300'
                  }`}
                >
                  {DIFFICULTY_LABELS[d]}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pause Button */}
        <button
          onClick={togglePause}
          disabled={gameState !== 'playing' && gameState !== 'paused'}
          className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-gray-300 text-sm hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {gameState === 'paused' ? '▶ 继续' : '⏸ 暂停'}
        </button>

        {/* Restart Button */}
        <button
          onClick={resetGame}
          className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-gray-300 text-sm hover:bg-white/10 transition-colors"
        >
          🔄 重新开始
        </button>
      </div>

      {/* Mobile D-Pad */}
      <div className="mt-6 md:hidden">
        <div className="grid grid-cols-3 gap-2 w-40 mx-auto">
          <div />
          <button
            onTouchStart={(e) => { e.preventDefault(); changeDirection('UP'); }}
            className="w-12 h-12 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center text-white text-xl active:bg-[#4ecdc4]/30 transition-colors mx-auto"
          >
            ↑
          </button>
          <div />
          <button
            onTouchStart={(e) => { e.preventDefault(); changeDirection('LEFT'); }}
            className="w-12 h-12 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center text-white text-xl active:bg-[#4ecdc4]/30 transition-colors mx-auto"
          >
            ←
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); togglePause(); }}
            className="w-12 h-12 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center text-white text-xs active:bg-[#4ecdc4]/30 transition-colors mx-auto"
          >
            ⏸
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); changeDirection('RIGHT'); }}
            className="w-12 h-12 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center text-white text-xl active:bg-[#4ecdc4]/30 transition-colors mx-auto"
          >
            →
          </button>
          <div />
          <button
            onTouchStart={(e) => { e.preventDefault(); changeDirection('DOWN'); }}
            className="w-12 h-12 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center text-white text-xl active:bg-[#4ecdc4]/30 transition-colors mx-auto"
          >
            ↓
          </button>
          <div />
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-4 text-center text-gray-500 text-xs hidden md:block">
        <p>方向键 / WASD 控制方向 · 空格键暂停 · 支持触屏滑动</p>
      </div>
    </div>
  );
}
