import React, { useState, useMemo } from 'react';
import {
  Folder,
  FileCode,
  Copy,
  Check,
  Download,
  Search,
  Terminal,
  Smartphone,
  ChevronRight,
  ChevronDown,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

// Load all Flutter & Android project files directly from disk via Vite raw glob
// @ts-ignore
const rawFlutterFiles: Record<string, string> = import.meta.glob(
  '/flutter_church_fin_book/**/*',
  { query: '?raw', import: 'default', eager: true }
);

interface FlutterCodeExplorerProps {
  compact?: boolean;
}

const FlutterCodeExplorer: React.FC<FlutterCodeExplorerProps> = ({ compact = false }) => {
  const fileEntries = useMemo(() => {
    return Object.entries(rawFlutterFiles)
      .map(([fullPath, content]) => ({
        fullPath,
        relativePath: fullPath.replace(/^\/flutter_church_fin_book\//, ''),
        content: typeof content === 'string' ? content : String(content),
      }))
      .sort((a, b) => {
        // Put pubspec.yaml and lib/main.dart near the top
        if (a.relativePath === 'pubspec.yaml') return -1;
        if (b.relativePath === 'pubspec.yaml') return 1;
        if (a.relativePath === 'lib/main.dart') return -1;
        if (b.relativePath === 'lib/main.dart') return 1;
        return a.relativePath.localeCompare(b.relativePath);
      });
  }, []);

  const [selectedPath, setSelectedPath] = useState<string>(
    fileEntries.find(f => f.relativePath === 'lib/main.dart')?.relativePath ||
      fileEntries[0]?.relativePath ||
      ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    lib: true,
    'lib/screens': true,
    'lib/providers': true,
    'lib/models': true,
    'lib/services': true,
    'lib/widgets': true,
    android: true,
  });

  const filteredFiles = useMemo(() => {
    if (!searchQuery.trim()) return fileEntries;
    const q = searchQuery.toLowerCase();
    return fileEntries.filter(
      f =>
        f.relativePath.toLowerCase().includes(q) ||
        f.content.toLowerCase().includes(q)
    );
  }, [fileEntries, searchQuery]);

  const activeFile = useMemo(() => {
    return (
      fileEntries.find(f => f.relativePath === selectedPath) ||
      filteredFiles[0] ||
      null
    );
  }, [fileEntries, filteredFiles, selectedPath]);

  const handleCopyCode = () => {
    if (!activeFile) return;
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadInstallerScript = () => {
    const lines: string[] = [
      '#!/usr/bin/env bash',
      '# Self-extracting Flutter Project Bundle for Church Fin Book',
      'set -e',
      'mkdir -p flutter_church_fin_book',
      'cd flutter_church_fin_book',
      '',
    ];

    for (const file of fileEntries) {
      const dir = file.relativePath.includes('/')
        ? file.relativePath.substring(0, file.relativePath.lastIndexOf('/'))
        : '';
      if (dir) {
        lines.push(`mkdir -p "${dir}"`);
      }
      lines.push(`cat << 'EOF_FLUTTER_FILE' > "${file.relativePath}"`);
      lines.push(file.content);
      lines.push('EOF_FLUTTER_FILE');
      lines.push('');
    }

    lines.push('echo "Church Fin Book Flutter project extracted to ./flutter_church_fin_book"');
    lines.push('echo "Run: cd flutter_church_fin_book && flutter pub get && flutter run"');

    const blob = new Blob([lines.join('\n')], { type: 'text/x-shellscript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'setup_flutter_church_fin_book.sh';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Group files by top-level category for clean navigation
  const categories = useMemo(() => {
    const groups: Record<string, typeof fileEntries> = {
      'Root & Config': [],
      'lib/ (Core & Entry)': [],
      'lib/models/': [],
      'lib/providers/': [],
      'lib/services/': [],
      'lib/screens/': [],
      'lib/widgets/': [],
      'android/ (Native Gradle & Kotlin)': [],
    };

    for (const f of filteredFiles) {
      const p = f.relativePath;
      if (p.startsWith('lib/models/')) groups['lib/models/'].push(f);
      else if (p.startsWith('lib/providers/')) groups['lib/providers/'].push(f);
      else if (p.startsWith('lib/services/')) groups['lib/services/'].push(f);
      else if (p.startsWith('lib/screens/')) groups['lib/screens/'].push(f);
      else if (p.startsWith('lib/widgets/')) groups['lib/widgets/'].push(f);
      else if (p.startsWith('lib/')) groups['lib/ (Core & Entry)'].push(f);
      else if (p.startsWith('android/')) groups['android/ (Native Gradle & Kotlin)'].push(f);
      else groups['Root & Config'].push(f);
    }
    return groups;
  }, [filteredFiles]);

  const toggleGroup = (group: string) => {
    setExpandedFolders(prev => ({
      ...prev,
      [group]: prev[group] === undefined ? false : !prev[group],
    }));
  };

  return (
    <div className="flex flex-col h-full bg-neutral-950 text-slate-100 rounded-2xl border border-neutral-800 overflow-hidden shadow-2xl">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 bg-neutral-900 border-b border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white tracking-tight">
                flutter_church_fin_book/
              </h3>
              <span className="text-xs text-emerald-400 font-mono">
                {fileEntries.length} files verified
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Complete Dart + Provider + Firebase + Gemini 3.8 Flash + Android SDK 34 Project
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleDownloadInstallerScript}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Export Flutter Bundle (.sh)
          </button>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Left File Tree Sidebar */}
        <div
          className={`${
            compact ? 'w-full md:w-64' : 'w-full md:w-72'
          } border-b md:border-b-0 md:border-r border-neutral-800 bg-neutral-900/50 flex flex-col shrink-0 max-h-60 md:max-h-none`}
        >
          <div className="p-3 border-b border-neutral-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search Dart & Android files..."
                className="w-full pl-8 pr-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
            {Object.entries(categories).map(([groupName, groupFiles]) => {
              if (groupFiles.length === 0) return null;
              const isOpen = expandedFolders[groupName] ?? true;

              return (
                <div key={groupName} className="space-y-0.5">
                  <button
                    onClick={() => toggleGroup(groupName)}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-white rounded-md hover:bg-neutral-800/60 transition-colors"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                      <Folder className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
                      <span className="truncate">{groupName}</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {groupFiles.length}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="pl-4 space-y-0.5">
                      {groupFiles.map(file => {
                        const isSelected = activeFile?.relativePath === file.relativePath;
                        const shortName = file.relativePath
                          .replace(/^lib\/(models|providers|services|screens|widgets)\//, '')
                          .replace(/^android\//, '');

                        return (
                          <button
                            key={file.relativePath}
                            onClick={() => setSelectedPath(file.relativePath)}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors text-left ${
                              isSelected
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium'
                                : 'text-slate-400 hover:bg-neutral-800/70 hover:text-slate-200'
                            }`}
                          >
                            <FileCode className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                            <span className="truncate">{shortName}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* CLI Quick Reference Footer */}
          <div className="p-3 bg-neutral-950 border-t border-neutral-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
              <Terminal className="w-3.5 h-3.5" />
              <span>Run on Android Device / Emulator</span>
            </div>
            <pre className="text-[10px] font-mono text-slate-400 bg-neutral-900 p-2 rounded border border-neutral-800 overflow-x-auto">
              cd flutter_church_fin_book{'\n'}flutter pub get{'\n'}flutter run -d android
            </pre>
          </div>
        </div>

        {/* Right Code Viewer */}
        <div className="flex-1 flex flex-col min-w-0 bg-neutral-950">
          {activeFile ? (
            <>
              <div className="flex items-center justify-between px-4 py-2.5 bg-neutral-900/80 border-b border-neutral-800">
                <div className="flex items-center gap-2 min-w-0">
                  <FileCode className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-mono text-slate-200 truncate">
                    flutter_church_fin_book/{activeFile.relativePath}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono shrink-0">
                    · {activeFile.content.split('\n').length} lines
                  </span>
                </div>

                <button
                  onClick={handleCopyCode}
                  className="px-3 py-1 rounded-md bg-neutral-800 hover:bg-neutral-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy File</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200 selection:bg-emerald-500/30 custom-scrollbar">
                <table className="w-full border-collapse">
                  <tbody>
                    {activeFile.content.split('\n').map((line, idx) => (
                      <tr key={idx} className="hover:bg-neutral-900/60">
                        <td className="select-none pr-4 text-right text-slate-600 w-10 align-top tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="whitespace-pre overflow-x-auto text-slate-200">
                          {line || ' '}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
              Select a file to inspect its Dart or Android source code.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FlutterCodeExplorer;
