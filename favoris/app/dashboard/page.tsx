'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type FavorisLink = {
  id: string;
  title: string;
  url: string;
};

type FavorisCategory = {
  id: string;
  name: string;
  links: FavorisLink[];
};

type FavorisBoard = {
  categories: FavorisCategory[];
};

type ChatMessage = { role: 'user' | 'assistant'; content: string };

const EMPTY_BOARD: FavorisBoard = {
  categories: [
    {
      id: 'demo',
      name: 'Liens IAHome',
      links: [
        { id: 'l1', title: 'Accueil IAHome', url: 'https://iahome.fr' },
        { id: 'l2', title: 'Applications', url: 'https://iahome.fr/applis' },
      ],
    },
  ],
};

function newId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeBoard(raw: unknown): FavorisBoard {
  if (!raw || typeof raw !== 'object') return EMPTY_BOARD;
  const categories = (raw as FavorisBoard).categories;
  if (!Array.isArray(categories) || categories.length === 0) return EMPTY_BOARD;
  return {
    categories: categories.map((cat) => ({
      id: typeof cat.id === 'string' ? cat.id : newId('cat'),
      name: typeof cat.name === 'string' ? cat.name : 'Sans titre',
      links: Array.isArray(cat.links)
        ? cat.links
            .filter((l) => l && typeof l.url === 'string')
            .map((l) => ({
              id: typeof l.id === 'string' ? l.id : newId('link'),
              title:
                typeof l.title === 'string' && l.title.trim()
                  ? l.title
                  : l.url,
              url: l.url,
            }))
        : [],
    })),
  };
}

export default function Dashboard() {
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>(
    'loading'
  );
  const [message, setMessage] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [board, setBoard] = useState<FavorisBoard>(EMPTY_BOARD);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [search, setSearch] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>(
    'idle'
  );
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = useCallback(
    async (nextBoard: FavorisBoard, nextChat: ChatMessage[], token: string) => {
      setSaveState('saving');
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ board: nextBoard, chatHistory: nextChat }),
      });
      if (!response.ok) {
        setSaveState('idle');
        return;
      }
      setSaveState('saved');
      window.setTimeout(() => setSaveState('idle'), 2000);
    },
    []
  );

  const scheduleSave = useCallback(
    (nextBoard: FavorisBoard, nextChat: ChatMessage[]) => {
      if (!accessToken) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        void persist(nextBoard, nextChat, accessToken);
      }, 700);
    },
    [accessToken, persist]
  );

  useEffect(() => {
    const bootstrap = async () => {
      const params = new URLSearchParams(window.location.search);
      const tokenFromUrl = params.get('token');
      const stored =
        sessionStorage.getItem('favoris-token') ||
        localStorage.getItem('favoris-token');
      const token = tokenFromUrl || stored;

      if (!token) {
        setStatus('error');
        setMessage(
          "Token d'accès requis. Ouvrez Favoris depuis la fiche IAHome (bouton d'accès)."
        );
        return;
      }

      const validateResponse = await fetch('/api/auth/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      if (!validateResponse.ok) {
        setStatus('error');
        setMessage('Accès refusé. Token invalide ou expiré.');
        return;
      }

      sessionStorage.setItem('favoris-token', token);
      localStorage.setItem('favoris-token', token);
      setAccessToken(token);

      if (tokenFromUrl) {
        const clean = new URL(window.location.href);
        clean.searchParams.delete('token');
        window.history.replaceState({}, '', clean.pathname + clean.search);
      }

      const syncResponse = await fetch('/api/sync', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (syncResponse.ok) {
        const data = (await syncResponse.json()) as {
          board?: unknown;
          chatHistory?: ChatMessage[];
          isExample?: boolean;
        };
        setBoard(
          data.isExample || !data.board
            ? EMPTY_BOARD
            : normalizeBoard(data.board)
        );
        if (Array.isArray(data.chatHistory)) {
          setChatHistory(data.chatHistory);
        }
      }

      setStatus('ready');
    };

    bootstrap().catch(() => {
      setStatus('error');
      setMessage('Erreur de chargement du dashboard.');
    });
  }, []);

  const filteredBoard = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return board;
    return {
      categories: board.categories
        .map((cat) => ({
          ...cat,
          links: cat.links.filter(
            (l) =>
              l.title.toLowerCase().includes(q) ||
              l.url.toLowerCase().includes(q)
          ),
        }))
        .filter((cat) => cat.links.length > 0),
    };
  }, [board, search]);

  const updateBoard = (updater: (prev: FavorisBoard) => FavorisBoard) => {
    setBoard((prev) => {
      const next = updater(prev);
      scheduleSave(next, chatHistory);
      return next;
    });
  };

  const addCategory = () => {
    updateBoard((prev) => ({
      categories: [
        ...prev.categories,
        { id: newId('cat'), name: 'Nouvelle catégorie', links: [] },
      ],
    }));
  };

  const addLink = (categoryId: string) => {
    const title = window.prompt('Titre du favori');
    const url = window.prompt('URL (https://...)');
    if (!url?.trim()) return;
    updateBoard((prev) => ({
      categories: prev.categories.map((cat) =>
        cat.id === categoryId
          ? {
              ...cat,
              links: [
                ...cat.links,
                {
                  id: newId('link'),
                  title: title?.trim() || url.trim(),
                  url: url.trim(),
                },
              ],
            }
          : cat
      ),
    }));
  };

  const removeLink = (categoryId: string, linkId: string) => {
    updateBoard((prev) => ({
      categories: prev.categories.map((cat) =>
        cat.id === categoryId
          ? { ...cat, links: cat.links.filter((l) => l.id !== linkId) }
          : cat
      ),
    }));
  };

  const askAssistant = () => {
    const input = window.prompt(
      'Décrivez un lien à ajouter (ex. : ajoute Google https://google.com dans Outils)'
    );
    if (!input?.trim() || !accessToken) return;

    const urlMatch = input.match(/https?:\/\/\S+/i);
    const userMsg: ChatMessage = { role: 'user', content: input.trim() };
    const nextChat = [...chatHistory, userMsg];

    if (urlMatch) {
      const url = urlMatch[0];
      const title =
        input.replace(url, '').replace(/ajoute|dans/gi, '').trim() || url;
      updateBoard((prev) => {
        const categories = [...prev.categories];
        if (categories.length === 0) {
          categories.push({
            id: newId('cat'),
            name: 'Mes liens',
            links: [],
          });
        }
        categories[0] = {
          ...categories[0],
          links: [
            ...categories[0].links,
            { id: newId('link'), title, url },
          ],
        };
        return { categories };
      });
      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: `Lien ajouté : ${title} → ${url}`,
      };
      const fullChat = [...nextChat, assistantMsg];
      setChatHistory(fullChat);
      scheduleSave(board, fullChat);
      return;
    }

    const assistantMsg: ChatMessage = {
      role: 'assistant',
      content:
        'Indiquez une URL complète (https://…) pour que je l’ajoute à vos favoris.',
    };
    const fullChat = [...nextChat, assistantMsg];
    setChatHistory(fullChat);
    scheduleSave(board, fullChat);
  };

  if (status === 'loading') {
    return (
      <main className="fav-loading">
        <p>Chargement de votre dashboard Favoris…</p>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="fav-error">
        <div className="fav-error-card">
          <p style={{ fontWeight: 600, color: '#fde68a' }}>Accès refusé</p>
          <p>{message}</p>
          <a href="https://iahome.fr/card/favoris" className="fav-btn">
            Retour à la fiche Favoris
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="fav-page">
      <header className="fav-header">
        <div className="fav-header-inner">
          <div>
            <h1 className="fav-title">Favoris IAHome</h1>
            <p className="fav-subtitle">
              Dashboard personnel synchronisé avec votre compte
            </p>
          </div>
          <div className="fav-actions">
            {saveState === 'saving' && (
              <span className="fav-save">Enregistrement…</span>
            )}
            {saveState === 'saved' && (
              <span className="fav-saved">Sauvegardé</span>
            )}
            <button
              type="button"
              className="fav-btn-primary"
              onClick={addCategory}
            >
              + Catégorie
            </button>
            <button
              type="button"
              className="fav-btn-secondary"
              onClick={askAssistant}
            >
              Assistant
            </button>
          </div>
        </div>
        <input
          type="search"
          className="fav-search"
          placeholder="Rechercher un favori…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </header>

      <div className="fav-grid">
        <section>
          {filteredBoard.categories.map((cat) => (
            <article key={cat.id} className="fav-card" style={{ marginBottom: '1rem' }}>
              <div className="fav-card-head">
                <h2>{cat.name}</h2>
                <button
                  type="button"
                  className="fav-link-add"
                  onClick={() => addLink(cat.id)}
                >
                  + Lien
                </button>
              </div>
              <ul className="fav-links">
                {cat.links.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <p className="fav-link-title">{link.title}</p>
                      <p className="fav-link-url">{link.url}</p>
                    </a>
                    <button
                      type="button"
                      className="fav-remove"
                      onClick={() => removeLink(cat.id, link.id)}
                    >
                      Retirer
                    </button>
                  </li>
                ))}
                {cat.links.length === 0 && (
                  <li className="fav-muted">Aucun lien.</li>
                )}
              </ul>
            </article>
          ))}
        </section>

        <aside className="fav-card fav-aside">
          <h2 className="fav-title" style={{ fontSize: '1.125rem' }}>
            Assistant (notes)
          </h2>
          <ul className="fav-chat">
            {chatHistory.length === 0 && (
              <li className="fav-muted">
                Utilisez « Assistant » pour ajouter des liens en une phrase avec
                une URL.
              </li>
            )}
            {chatHistory.map((msg, i) => (
              <li
                key={`${msg.role}-${i}`}
                className={`fav-chat-msg ${
                  msg.role === 'user' ? 'fav-chat-user' : 'fav-chat-bot'
                }`}
              >
                <strong>{msg.role === 'user' ? 'Vous' : 'IAHome'} :</strong>{' '}
                {msg.content}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}