
import { useEffect, useRef, useState } from "react";
import "./App.css";

// ===============================
// GAME LEVELS
// ===============================

const levels = {
  Easy: {
    pairs: 4,
    icon: "🌷",
    description: "Perfect for beginners",
  },
  Medium: {
    pairs: 8,
    icon: "🦋",
    description: "A little challenge",
  },
  Hard: {
    pairs: 12,
    icon: "👑",
    description: "Test your memory!",
  },
};

const emojis = [
  "🍓", "🌸", "🍒", "🦋",
  "🍉", "🎀", "🍰", "💗",
  "🌷", "🍩", "🧁", "💐",
];

// ===============================
// CREATE AND SHUFFLE CARDS
// ===============================

function createCards(pairCount) {
  return [...emojis.slice(0, pairCount), ...emojis.slice(0, pairCount)]
    .map((emoji, index) => ({
      id: index,
      emoji,
    }))
    .sort(() => Math.random() - 0.5);
}

// ===============================
// LOCAL STORAGE
// ===============================

function getSavedScores() {
  try {
    return JSON.parse(
      localStorage.getItem("memoryBestScores")
    ) || {};
  } catch {
    return {};
  }
}

// ===============================
// SOUND EFFECTS
// ===============================

function playSound(type) {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    const audio = new AudioContextClass();

    const sounds = {
      flip: [523],
      match: [523, 659],
      wrong: [300],
      win: [523, 659, 784, 1046],
    };

    const frequencies = sounds[type] || [523];

    frequencies.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;

      const start = audio.currentTime + index * 0.15;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(
        0.07,
        start + 0.03
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + 0.25
      );

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start(start);
      oscillator.stop(start + 0.26);
    });

    setTimeout(() => audio.close(), 1200);
  } catch {
    // Audio is optional
  }
}

// ===============================
// MAIN APP
// ===============================

function App() {
  const [level, setLevel] = useState("Medium");

  const [cards, setCards] = useState(() =>
    createCards(8)
  );

  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);

  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);

  const [started, setStarted] = useState(false);
  const [welcome, setWelcome] = useState(true);

  const [soundOn, setSoundOn] = useState(true);

  const [bestScores, setBestScores] =
    useState(getSavedScores);

  const timeoutRef = useRef(null);

  const pairCount = levels[level].pairs;
  const totalCards = pairCount * 2;

  const won = matched.length === totalCards;

  const progress = Math.round(
    (matched.length / totalCards) * 100
  );

  // ===============================
  // SOUND CONTROL
  // ===============================

  const sound = (type) => {
    if (soundOn) {
      playSound(type);
    }
  };

  // ===============================
  // TIMER
  // ===============================

  useEffect(() => {
    if (!started || won || welcome) return;

    const timer = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [started, won, welcome]);

  // ===============================
  // SAVE BEST SCORE
  // ===============================

  useEffect(() => {
    if (!won) return;

    const oldBest = bestScores[level];

    if (oldBest === undefined || moves < oldBest) {
      const updatedScores = {
        ...bestScores,
        [level]: moves,
      };

      setBestScores(updatedScores);

      localStorage.setItem(
        "memoryBestScores",
        JSON.stringify(updatedScores)
      );
    }
  }, [won, moves, level]);

  // ===============================
  // WIN SOUND
  // ===============================

  useEffect(() => {
    if (won && started) {
      sound("win");
    }
  }, [won]);

  // ===============================
  // FORMAT TIME
  // ===============================

  const formatTime = () => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return (
      String(minutes).padStart(2, "0") +
      ":" +
      String(remainingSeconds).padStart(2, "0")
    );
  };

  // ===============================
  // CLEAR PENDING TIMEOUT
  // ===============================

  const clearPendingTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingTimeout();
  }, []);

  // ===============================
  // START GAME
  // ===============================

  const startGame = () => {
    clearPendingTimeout();

    setCards(createCards(pairCount));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setSeconds(0);

    setWelcome(false);
    setStarted(true);
  };

  // ===============================
  // RESTART GAME
  // ===============================

  const restartGame = () => {
    clearPendingTimeout();

    setCards(createCards(pairCount));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setSeconds(0);

    setStarted(true);
    setWelcome(false);
  };

  // ===============================
  // CHANGE LEVEL
  // ===============================

  const changeLevel = (newLevel) => {
    clearPendingTimeout();

    setLevel(newLevel);

    setCards(
      createCards(levels[newLevel].pairs)
    );

    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setSeconds(0);

    setStarted(!welcome);
  };

  // ===============================
  // GO HOME
  // ===============================

  const goHome = () => {
    clearPendingTimeout();

    setCards(createCards(pairCount));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setSeconds(0);

    setStarted(false);
    setWelcome(true);
  };

  // ===============================
  // HANDLE CARD CLICK
  // ===============================

  const handleCardClick = (card) => {
    if (
      !started ||
      flipped.length === 2 ||
      flipped.includes(card.id) ||
      matched.includes(card.id)
    ) {
      return;
    }

    sound("flip");

    const newFlipped = [...flipped, card.id];

    setFlipped(newFlipped);

    // Two cards selected
    if (newFlipped.length === 2) {
      setMoves((previous) => previous + 1);

      const firstCard = cards.find(
        (item) => item.id === newFlipped[0]
      );

      // MATCH FOUND
      if (firstCard.emoji === card.emoji) {
        sound("match");

        setMatched((previous) => [
          ...previous,
          ...newFlipped,
        ]);

        setFlipped([]);
      }

      // WRONG MATCH
      else {
        sound("wrong");

        timeoutRef.current = setTimeout(() => {
          setFlipped([]);
          timeoutRef.current = null;
        }, 850);
      }
    }
  };

  // ===============================
  // RENDER
  // ===============================

  return (
    <main className="app">

      {/* DECORATIONS */}

      <div className="decor decor-one">✿</div>
      <div className="decor decor-two">♡</div>
      <div className="decor decor-three">✧</div>
      <div className="decor decor-four">🌸</div>

      <div className="game-container">

        {/* TOP BAR */}

        <div className="top-bar">

          <span className="brand">
            ♡ Memory Bloom
          </span>

          <button
            className="sound-button"
            onClick={() => setSoundOn(!soundOn)}
          >
            {soundOn ? "♪ Sound ON" : "♪ Sound OFF"}
          </button>

        </div>

        {/* WELCOME SCREEN */}

        {welcome ? (

          <section className="welcome-screen">

            <div className="welcome-flower">
              🌸
            </div>

            <p className="subtitle">
              A LITTLE GAME FOR YOU
            </p>

            <h1>
              Memory <span>Bloom</span>
            </h1>

            <p className="welcome-description">
              Relax, have fun and discover
              <br />
              the magic of matching pairs.
            </p>

            <div className="welcome-decoration">
              🌷　🦋　🎀　🍓
            </div>

            {/* SELECT LEVEL */}

            <div className="welcome-level">

              <p>Choose your difficulty</p>

              <div className="levels">

                {Object.keys(levels).map((name) => (

                  <button
                    key={name}
                    className={`level-card ${
                      level === name ? "active-level" : ""
                    }`}
                    onClick={() => changeLevel(name)}
                  >

                    <span className="level-icon">
                      {levels[name].icon}
                    </span>

                    <strong>{name}</strong>

                    <small>
                      {levels[name].description}
                    </small>

                  </button>

                ))}

              </div>

            </div>

            <button
              className="play-button"
              onClick={startGame}
            >
              Play Now <span>♡</span>
            </button>

            <p className="welcome-footer">
              Take a breath and enjoy your moment ✨
            </p>

          </section>

        ) : (

          <>

            {/* GAME HEADER */}

            <header className="header">

              <p className="subtitle">
                THE LITTLE HAPPY GAME
              </p>

              <h1>
                Memory <span>Bloom</span>
              </h1>

              <p className="description">
                Find all matching pairs! 🌸
              </p>

            </header>

            {/* LEVELS */}

            <section className="levels-section">

              <div className="section-heading">
                <span>Choose your level</span>
                <span className="tiny-heart">♡</span>
              </div>

              <div className="levels">

                {Object.keys(levels).map((name) => (

                  <button
                    key={name}
                    className={`level-card ${
                      level === name ? "active-level" : ""
                    }`}
                    onClick={() => changeLevel(name)}
                  >

                    <span className="level-icon">
                      {levels[name].icon}
                    </span>

                    <strong>{name}</strong>

                    <small>
                      {levels[name].description}
                    </small>

                  </button>

                ))}

              </div>

            </section>

            {/* STATISTICS */}

            <section className="stats">

              <div className="stat-card">
                <span className="stat-icon">🎯</span>
                <div>
                  <p>Moves</p>
                  <h2>{moves}</h2>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon">⏱️</span>
                <div>
                  <p>Time</p>
                  <h2>{formatTime()}</h2>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon">💖</span>
                <div>
                  <p>Matches</p>
                  <h2>
                    {matched.length / 2}/{pairCount}
                  </h2>
                </div>
              </div>

              <div className="stat-card best-card">
                <span className="stat-icon">🏆</span>
                <div>
                  <p>Best</p>
                  <h2>
                    {bestScores[level] ?? "--"}
                  </h2>
                </div>
              </div>

            </section>

            {/* PROGRESS */}

            <section className="progress-container">

              <div className="progress-info">
                <span>Your progress</span>
                <span>{progress}%</span>
              </div>

              <div className="progress-bar">

                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />

              </div>

            </section>

            {/* MEMORY CARDS */}

            <section
              className={`game-grid grid-${level.toLowerCase()}`}
            >

              {cards.map((card) => {

                const isFlipped =
                  flipped.includes(card.id);

                const isMatched =
                  matched.includes(card.id);

                return (

                  <button
                    key={card.id}
                    className={`memory-card ${
                      isFlipped || isMatched ? "flipped" : ""
                    } ${isMatched ? "matched" : ""}`}
                    onClick={() => handleCardClick(card)}
                    disabled={
                      !started ||
                      isMatched ||
                      flipped.includes(card.id)
                    }
                    aria-label={
                      isFlipped || isMatched
                        ? card.emoji
                        : "Reveal card"
                    }
                  >

                    <span className="card-inner">

                      <span className="card-front">
                        ♡
                      </span>

                      <span className="card-back">
                        {card.emoji}
                      </span>

                    </span>

                  </button>

                );

              })}

            </section>

            {/* VICTORY SCREEN */}

            {won && (

              <section className="win-message">

                <div className="confetti-container">

                  {Array.from({ length: 35 }, (_, index) => (

                    <span
                      key={index}
                      className="confetti-piece"
                      style={{
                        left: `${(index * 37) % 100}%`,
                        animationDelay: `${(index % 10) * 0.15}s`,
                      }}
                    >
                      {index % 2 === 0 ? "♥" : "✦"}
                    </span>

                  ))}

                </div>

                <div className="win-emoji">
                  🏆
                </div>

                <h2>You did it!</h2>

                <p>
                  You found all {pairCount} pairs!
                </p>

                <div className="win-details">

                  <span>🎯 {moves} Moves</span>
                  <span>⏱️ {formatTime()}</span>

                </div>

                <h3>
                  You're amazing! 💗
                </h3>

              </section>

            )}

            {/* GAME BUTTONS */}

            <div className="game-actions">

              <button
                className="restart-button"
                onClick={restartGame}
              >
                ↻ New Game
              </button>

              <button
                className="home-button"
                onClick={goHome}
              >
                ♡ Home
              </button>

            </div>

          </>

        )}

        {/* FOOTER */}

        <footer>
          Made with <span>♥</span> for happy minds
        </footer>

      </div>

    </main>
  );
}

export default App;
