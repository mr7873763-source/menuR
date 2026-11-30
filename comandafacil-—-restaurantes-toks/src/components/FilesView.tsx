import {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, FilePlus2, FileText, PencilLine, RefreshCw} from 'lucide-react';
import {createFile, listFiles, readFile, writeFile} from '../api/client';
import type {ActiveView, FileReadResult, SessionData} from '../types';

interface FilesViewProps {
  mode: Extract<ActiveView, 'read' | 'write' | 'create'>;
  session: SessionData;
  files: string[];
  onFilesUpdated: (nextFiles: string[]) => void;
  onChangeMode: (nextMode: Extract<ActiveView, 'read' | 'write' | 'create'>) => void;
  onUserActivity: () => void;
}

export function FilesView({
  mode,
  session,
  files,
  onFilesUpdated,
  onChangeMode,
  onUserActivity,
}: FilesViewProps) {
  const [selectedFile, setSelectedFile] = useState<string>(files[0] || 'menu.txt');
  const [readInput, setReadInput] = useState<string>(files[0] || 'menu.txt');
  const [writeTarget, setWriteTarget] = useState<string>(files[0] || 'inventario.txt');
  const [writeText, setWriteText] = useState<string>('');
  const [createName, setCreateName] = useState<string>('');
  const [createText, setCreateText] = useState<string>('');

  const [fileData, setFileData] = useState<FileReadResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function loadFileContent(nombre: string) {
    setIsLoading(true);
    setError(null);
    try {
      const data = await readFile(nombre);
      setFileData(data);
      setSelectedFile(data.nombre);
      setReadInput(data.nombre);
      setWriteTarget(data.nombre);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo leer el archivo');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (selectedFile) {
      loadFileContent(selectedFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshList() {
    onUserActivity();
    try {
      const next = await listFiles();
      onFilesUpdated(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al listar archivos');
    }
  }

  function handleSelectFromSidebar(nombre: string) {
    onUserActivity();
    setSuccessMsg(null);
    setError(null);
    setReadInput(nombre);
    setWriteTarget(nombre);
    loadFileContent(nombre);
  }

  async function handleReadSubmit(event: React.FormEvent) {
    event.preventDefault();
    onUserActivity();
    setSuccessMsg(null);
    await loadFileContent(readInput);
  }

  async function handleWriteSubmit(event: React.FormEvent) {
    event.preventDefault();
    onUserActivity();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const res = await writeFile({
        nombre: writeTarget,
        texto: writeText,
        nickname: session.nickname,
        fecha: session.fechaTexto,
      });
      setWriteText('');
      setSuccessMsg(res.mensaje);
      await loadFileContent(res.nombre);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo escribir en el archivo');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreateSubmit(event: React.FormEvent) {
    event.preventDefault();
    onUserActivity();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const res = await createFile({
        nombre: createName,
        texto: createText,
        nickname: session.nickname,
        fecha: session.fechaTexto,
      });
      setCreateName('');
      setCreateText('');
      setSuccessMsg(res.mensaje);
      const nextList = await listFiles();
      onFilesUpdated(nextList);
      await loadFileContent(res.nombre);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el archivo');
    } finally {
      setIsLoading(false);
    }
  }

  const normalizedPreviewName = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return 'archivo.txt';
    return trimmed.endsWith('.txt') ? trimmed : `${trimmed}.txt`;
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Lista lateral de archivos disponibles */}
      <aside className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Archivos disponibles
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {files.length} archivos .txt en el directorio
            </p>
          </div>
          <button
            type="button"
            onClick={refreshList}
            aria-label="Actualizar lista de archivos"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-3 space-y-1">
          {files.map((nombre) => {
            const active = selectedFile === nombre;
            return (
              <li key={nombre}>
                <button
                  type="button"
                  onClick={() => handleSelectFromSidebar(nombre)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-mono text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-50 font-semibold text-amber-900'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileText
                    className={`h-4 w-4 shrink-0 ${active ? 'text-amber-700' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{nombre}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Panel principal de operación de archivos */}
      <div className="space-y-6 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="grid w-full grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1 sm:w-auto">
            <button
              type="button"
              onClick={() => {
                onUserActivity();
                setError(null);
                setSuccessMsg(null);
                onChangeMode('read');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                mode === 'read'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              1. Leer archivo
            </button>
            <button
              type="button"
              onClick={() => {
                onUserActivity();
                setError(null);
                setSuccessMsg(null);
                onChangeMode('write');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                mode === 'write'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
              2. Escribir
            </button>
            <button
              type="button"
              onClick={() => {
                onUserActivity();
                setError(null);
                setSuccessMsg(null);
                onChangeMode('create');
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                mode === 'create'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              3. Crear archivo
            </button>
          </div>
        </div>

        {/* Mensajes de estado */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Opción 1: Leer archivo */}
        {mode === 'read' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              1. Leer archivo
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Escribe el nombre del archivo o selecciónalo a la izquierda. Si omites{' '}
              <span className="font-mono text-xs">.txt</span>, se agrega automáticamente.
            </p>

            <form onSubmit={handleReadSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={readInput}
                onChange={(e) => setReadInput(e.target.value)}
                placeholder="Ej. menu o menu.txt"
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-amber-700 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                Abrir archivo
              </button>
            </form>
          </section>
        )}

        {/* Opción 2: Escribir en archivo */}
        {mode === 'write' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              2. Escribir en archivo existente
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Agrega texto al final del archivo sin borrar el contenido anterior, registrando fecha
              y usuario.
            </p>

            <form onSubmit={handleWriteSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="write-target"
                  className="block text-xs font-medium text-slate-700"
                >
                  Archivo a modificar (se completará a {normalizedPreviewName(writeTarget)})
                </label>
                <input
                  id="write-target"
                  type="text"
                  value={writeTarget}
                  onChange={(e) => setWriteTarget(e.target.value)}
                  placeholder="Ej. inventario.txt"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-amber-700 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="write-text" className="block text-xs font-medium text-slate-700">
                  Texto que deseas agregar
                </label>
                <textarea
                  id="write-text"
                  rows={3}
                  value={writeText}
                  onChange={(e) => setWriteText(e.target.value)}
                  placeholder="Ej. Se recibieron 10 kg adicionales de pollo"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-amber-700 focus:outline-none"
                />
                <p className="mt-1.5 font-mono text-xs text-slate-500">
                  Vista previa: [Modificado el {session.fechaTexto} por {session.nickname}]{' '}
                  {writeText.trim() || '...'}
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="rounded-lg bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? 'Guardando...' : 'Agregar texto al archivo'}
              </button>
            </form>
          </section>
        )}

        {/* Opción 3: Crear archivo */}
        {mode === 'create' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              3. Crear archivo nuevo
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Crea un nuevo archivo <span className="font-mono text-xs">.txt</span> con fecha y
              nickname. Falla si ya existe otro archivo con ese nombre.
            </p>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="create-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Nombre del archivo nuevo (ej. notas → {normalizedPreviewName(createName)})
                </label>
                <input
                  id="create-name"
                  type="text"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="notas"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-amber-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="create-content"
                  className="block text-xs font-medium text-slate-700"
                >
                  Contenido inicial del archivo
                </label>
                <textarea
                  id="create-content"
                  rows={4}
                  value={createText}
                  onChange={(e) => setCreateText(e.target.value)}
                  placeholder="Escribe las notas o registros del archivo..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-amber-700 focus:outline-none"
                />
                <p className="mt-1.5 font-mono text-xs text-slate-500">
                  Encabezado automático: Creado el {session.fechaTexto} por {session.nickname}
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="rounded-lg bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? 'Creando...' : 'Crear archivo .txt'}
              </button>
            </form>
          </section>
        )}

        {/* Visor de contenido del archivo actual */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="font-mono text-sm font-semibold text-slate-900">
              {fileData ? fileData.nombre : 'Sin archivo seleccionado'}
            </h3>
            {fileData && (
              <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                <span>{fileData.lineas} líneas</span>
                <span aria-hidden="true">·</span>
                <span>{fileData.bytes} bytes</span>
              </div>
            )}
          </div>

          {isLoading && !fileData ? (
            <div className="mt-4 h-36 animate-pulse rounded-lg bg-slate-100" />
          ) : fileData ? (
            <pre className="mt-4 max-h-96 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-900 whitespace-pre-wrap">
              {fileData.contenido || '(Archivo vacío)'}
            </pre>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              Selecciona un archivo de la lista para visualizar su contenido.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
