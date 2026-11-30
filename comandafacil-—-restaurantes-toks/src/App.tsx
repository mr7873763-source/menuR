import {useCallback, useEffect, useRef, useState} from 'react';
import {fetchBootstrap, listFiles} from './api/client';
import {ExitScreen} from './components/ExitScreen';
import {FilesView} from './components/FilesView';
import {InactivityModal} from './components/InactivityModal';
import {OrderView} from './components/OrderView';
import {SessionGate} from './components/SessionGate';
import {SessionToolbar} from './components/SessionToolbar';
import {TopBar} from './components/TopBar';
import type {ActiveView, SessionData} from './types';

export default function App() {
  const [session, setSession] = useState<SessionData | null>(null);
  const [hasExited, setHasExited] = useState(false);
  const [lastUser, setLastUser] = useState('');
  const [activeView, setActiveView] = useState<ActiveView>('order');
  const [files, setFiles] = useState<string[]>([
    'menu.txt',
    'meseros.txt',
    'inventario.txt',
    'ticket_mesa_5.txt',
  ]);
  const [showMatrix, setShowMatrix] = useState(false);

  // Control de inactividad (limite_minutos = 10)
  const lastActivityRef = useRef<number>(Date.now());
  const [inactiveMinutes, setInactiveMinutes] = useState<number>(0);
  const [showInactivityModal, setShowInactivityModal] = useState(false);

  const resetInactivityTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    setInactiveMinutes(0);
    setShowInactivityModal(false);
  }, []);

  useEffect(() => {
    fetchBootstrap()
      .then((data) => {
        if (Array.isArray(data.archivos) && data.archivos.length > 0) {
          setFiles(data.archivos);
        }
      })
      .catch(() => {
        // Se cargara nuevamente al iniciar sesion
      });
  }, []);

  useEffect(() => {
    if (!session) return;
    lastActivityRef.current = Date.now();
    setInactiveMinutes(0);

    const interval = setInterval(() => {
      const elapsedSeconds = Math.floor((Date.now() - lastActivityRef.current) / 1000);
      const mins = Math.floor(elapsedSeconds / 60);
      setInactiveMinutes(mins);
      if (mins >= session.limiteMinutos) {
        setShowInactivityModal(true);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [session]);

  async function handleAuthenticated(nextSession: SessionData) {
    setSession(nextSession);
    setLastUser(nextSession.nickname);
    setHasExited(false);
    setActiveView('order');
    resetInactivityTimer();
    try {
      const updated = await listFiles();
      setFiles(updated);
    } catch {
      // Mantiene lista inicial
    }
  }

  function handleSelectView(view: ActiveView) {
    resetInactivityTimer();
    setActiveView(view);
  }

  function handleSwitchUser() {
    setShowInactivityModal(false);
    setShowMatrix(false);
    setSession(null);
  }

  function handleExit() {
    if (session) {
      setLastUser(session.nickname);
    }
    setShowInactivityModal(false);
    setShowMatrix(false);
    setSession(null);
    setHasExited(true);
  }

  function handleSelectMatrixOption(optionNumber: number) {
    resetInactivityTimer();
    if (optionNumber === 1) {
      setActiveView('read');
    } else if (optionNumber === 2) {
      setActiveView('write');
    } else if (optionNumber === 3) {
      setActiveView('create');
    } else if (optionNumber === 4) {
      setActiveView('order');
    } else if (optionNumber === 5) {
      handleSwitchUser();
    } else if (optionNumber === 6) {
      handleExit();
    }
  }

  async function handleOrderSaved(archivo: string) {
    if (!files.includes(archivo)) {
      setFiles((prev) => [...prev, archivo]);
    }
    try {
      const next = await listFiles();
      setFiles(next);
    } catch {
      // List already updated locally
    }
  }

  if (hasExited) {
    return (
      <ExitScreen
        lastUser={lastUser || 'Usuario'}
        onRestart={() => {
          setHasExited(false);
        }}
      />
    );
  }

  if (!session) {
    return <SessionGate onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeView={activeView}
        onSelectView={handleSelectView}
        onSwitchUser={handleSwitchUser}
      />

      <SessionToolbar
        session={session}
        inactiveMinutes={inactiveMinutes}
        showMatrix={showMatrix}
        onToggleMatrix={() => {
          resetInactivityTimer();
          setShowMatrix((prev) => !prev);
        }}
        onSelectMatrixOption={handleSelectMatrixOption}
        onExit={handleExit}
        activeView={activeView}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        {activeView === 'order' ? (
          <OrderView
            session={session}
            onOrderSaved={handleOrderSaved}
            onUserActivity={resetInactivityTimer}
          />
        ) : (
          <FilesView
            mode={activeView}
            session={session}
            files={files}
            onFilesUpdated={setFiles}
            onChangeMode={handleSelectView}
            onUserActivity={resetInactivityTimer}
          />
        )}
      </main>

      {showInactivityModal && (
        <InactivityModal
          minutesElapsed={Math.max(session.limiteMinutos, inactiveMinutes)}
          onContinue={resetInactivityTimer}
          onSwitchUser={handleSwitchUser}
        />
      )}
    </div>
  );
}
