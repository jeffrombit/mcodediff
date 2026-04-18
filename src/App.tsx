import React, { useState, useEffect, useCallback } from 'react';
import { diffLines, diffChars, diffWords, Change } from 'diff';
import { cn } from './lib/utils';
import { ArrowRightLeft, Code2, FileDiff, Copy, X, Download, MessageSquare, MessageSquareOff, Eye, EyeOff, Plus, List, Rows, Hash, Maximize, Minimize, Trash2, Sun, Moon, Type, FileText, AlignJustify } from 'lucide-react';
import Editor from 'react-simple-code-editor';
import Prism from 'prismjs';
import 'prismjs/components/prism-matlab';
import 'prismjs/components/prism-python';
import 'prismjs/themes/prism.css'; // Default theme, we can customize or override

export default function App() {
  // Slots state - Initialize from localStorage if available
  const [leftSlots, setLeftSlots] = useState<string[]>(() => {
    const saved = localStorage.getItem('matlab-diff-leftSlots');
    return saved ? JSON.parse(saved) : [''];
  });
  const [rightSlots, setRightSlots] = useState<string[]>(() => {
    const saved = localStorage.getItem('matlab-diff-rightSlots');
    return saved ? JSON.parse(saved) : [''];
  });
  const [activeLeftSlot, setActiveLeftSlot] = useState(() => {
    const saved = localStorage.getItem('matlab-diff-activeLeftSlot');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [activeRightSlot, setActiveRightSlot] = useState(() => {
    const saved = localStorage.getItem('matlab-diff-activeRightSlot');
    return saved ? parseInt(saved, 10) : 0;
  });

  const [diffResult, setDiffResult] = useState<Change[] | null>(null);
  const [activeTab, setActiveTab] = useState<'input' | 'diff'>('input');
  const [inputTab, setInputTab] = useState<'left' | 'right'>('left');
  const [showComments, setShowComments] = useState(false);
  const [showOnlyChanges, setShowOnlyChanges] = useState(false);
  const [blockView, setBlockView] = useState(true);
  const [showLineNumbers, setShowLineNumbers] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [language, setLanguage] = useState<'matlab' | 'python'>('matlab');
  const [diffHighlightMode, setDiffHighlightMode] = useState<'char' | 'word' | 'line'>('word');
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'eye'>(() => {
    const saved = localStorage.getItem('matlab-diff-themeMode');
    // Migration from old boolean
    if (!saved) {
        const oldEye = localStorage.getItem('matlab-diff-eyeProtectionMode');
        if (oldEye) return JSON.parse(oldEye) ? 'eye' : 'light';
        return 'light';
    }
    return saved as 'light' | 'dark' | 'eye';
  });
  const mainRef = React.useRef<HTMLDivElement>(null);

  const themes = {
    light: {
      bgMain: 'bg-slate-50',
      bgCard: 'bg-white',
      bgHeader: 'bg-white',
      textMain: 'text-slate-900',
      textSec: 'text-slate-600',
      textMuted: 'text-slate-400',
      border: 'border-slate-200',
      borderLight: 'border-slate-100',
      hoverBg: 'hover:bg-slate-50',
      tabBg: 'bg-slate-200',
      activeTabBg: 'bg-white',
      activeTabText: 'text-blue-700',
      inactiveTabText: 'text-slate-600 hover:text-slate-900',
      iconBtnBg: 'bg-white',
      iconBtnText: 'text-slate-600',
      iconBtnBorder: 'border-slate-200',
      iconBtnHover: 'hover:bg-slate-50',
      iconBtnActiveBg: 'bg-blue-50',
      iconBtnActiveText: 'text-blue-700',
      iconBtnActiveBorder: 'border-blue-200',
      diffAddedBg: 'bg-green-50/50',
      diffRemovedBg: 'bg-red-50/50',
      diffAddedText: 'text-green-900',
      diffRemovedText: 'text-red-900',
      diffGutterAdded: 'bg-green-50',
      diffGutterRemoved: 'bg-red-50',
      diffBorder: 'border-slate-100',
      diffCharAddedBg: 'bg-green-200',
      diffCharRemovedBg: 'bg-red-200',
      diffCharAddedBorder: 'border-green-400',
      diffCharRemovedBorder: 'border-red-400',
      prismTheme: 'light'
    },
    dark: {
      bgMain: 'bg-slate-950',
      bgCard: 'bg-slate-900',
      bgHeader: 'bg-slate-900',
      textMain: 'text-slate-100',
      textSec: 'text-slate-400',
      textMuted: 'text-slate-500',
      border: 'border-slate-800',
      borderLight: 'border-slate-800/50',
      hoverBg: 'hover:bg-slate-800',
      tabBg: 'bg-slate-800',
      activeTabBg: 'bg-slate-700',
      activeTabText: 'text-blue-400',
      inactiveTabText: 'text-slate-400 hover:text-slate-200',
      iconBtnBg: 'bg-slate-900',
      iconBtnText: 'text-slate-400',
      iconBtnBorder: 'border-slate-800',
      iconBtnHover: 'hover:bg-slate-800',
      iconBtnActiveBg: 'bg-blue-900/20',
      iconBtnActiveText: 'text-blue-400',
      iconBtnActiveBorder: 'border-blue-800',
      diffAddedBg: 'bg-green-900/20',
      diffRemovedBg: 'bg-red-900/20',
      diffAddedText: 'text-green-100',
      diffRemovedText: 'text-red-100',
      diffGutterAdded: 'bg-green-900/40',
      diffGutterRemoved: 'bg-red-900/40',
      diffBorder: 'border-slate-800',
      diffCharAddedBg: 'bg-green-800',
      diffCharRemovedBg: 'bg-red-800',
      diffCharAddedBorder: 'border-green-600',
      diffCharRemovedBorder: 'border-red-600',
      prismTheme: 'dark'
    },
    eye: {
      bgMain: 'bg-[#fcf8e3]',
      bgCard: 'bg-[#fffdf5]',
      bgHeader: 'bg-[#fffdf5]',
      textMain: 'text-[#2c241b]',
      textSec: 'text-[#5c4b37]',
      textMuted: 'text-[#8c7b67]',
      border: 'border-[#e6dec3]',
      borderLight: 'border-[#f0e9d2]',
      hoverBg: 'hover:bg-[#f5f0db]',
      tabBg: 'bg-[#e6dec3]',
      activeTabBg: 'bg-[#fffdf5]',
      activeTabText: 'text-[#8c5b37]',
      inactiveTabText: 'text-[#5c4b37] hover:text-[#2c241b]',
      iconBtnBg: 'bg-[#fffdf5]',
      iconBtnText: 'text-[#5c4b37]',
      iconBtnBorder: 'border-[#e6dec3]',
      iconBtnHover: 'hover:bg-[#f5f0db]',
      iconBtnActiveBg: 'bg-[#fae6c3]',
      iconBtnActiveText: 'text-[#8c5b37]',
      iconBtnActiveBorder: 'border-[#d6ceb3]',
      diffAddedBg: 'bg-[#e3fce3]',
      diffRemovedBg: 'bg-[#fce3e3]',
      diffAddedText: 'text-[#1b4b1b]',
      diffRemovedText: 'text-[#4b1b1b]',
      diffGutterAdded: 'bg-[#d2f0d2]',
      diffGutterRemoved: 'bg-[#f0d2d2]',
      diffBorder: 'border-[#f0e9d2]',
      diffCharAddedBg: 'bg-[#b8e6b8]',
      diffCharRemovedBg: 'bg-[#e6b8b8]',
      diffCharAddedBorder: 'border-[#8cba8c]',
      diffCharRemovedBorder: 'border-[#ba8c8c]',
      prismTheme: 'light'
    }
  };
  const currentTheme = themes[themeMode];

  // Derived state for current code
  const currentLeftCode = leftSlots[activeLeftSlot] || '';
  const currentRightCode = rightSlots[activeRightSlot] || '';

  // Simple heuristic to detect language
  const detectLanguage = (code: string): 'matlab' | 'python' => {
    if (!code) return 'matlab'; // Default
    
    // Python indicators
    const pythonScore = (
      (code.match(/import\s+\w+/g) || []).length * 2 +
      (code.match(/def\s+\w+\s*\(/g) || []).length * 3 +
      (code.match(/print\s*\(/g) || []).length +
      (code.match(/#/g) || []).length + 
      (code.match(/:\s*$/gm) || []).length * 2 // Indentation blocks
    );

    // MATLAB indicators
    const matlabScore = (
      (code.match(/function\s+/g) || []).length * 3 +
      (code.match(/end\s*$/gm) || []).length * 2 +
      (code.match(/disp\s*\(/g) || []).length +
      (code.match(/%/g) || []).length +
      (code.match(/;/g) || []).length // Semicolons are common in MATLAB
    );

    return pythonScore > matlabScore ? 'python' : 'matlab';
  };

  // Update language when code changes
  useEffect(() => {
    const codeToCheck = inputTab === 'left' ? currentLeftCode : currentRightCode;
    if (codeToCheck) {
        setLanguage(detectLanguage(codeToCheck));
    }
  }, [currentLeftCode, currentRightCode, inputTab]);

  // Handle Full Screen and Wake Lock
  useEffect(() => {
    let wakeLock: any = null;

    const onFullScreenChange = async () => {
        const isFull = !!document.fullscreenElement;
        setIsFullScreen(isFull);

        if (isFull) {
            // Request Wake Lock
            try {
                if ('wakeLock' in navigator) {
                    wakeLock = await (navigator as any).wakeLock.request('screen');
                }
            } catch (err) {
                console.error('Wake Lock error:', err);
            }
        } else {
            // Release Wake Lock
            if (wakeLock) {
                await wakeLock.release();
                wakeLock = null;
            }
        }
    };

    document.addEventListener('fullscreenchange', onFullScreenChange);
    return () => {
        document.removeEventListener('fullscreenchange', onFullScreenChange);
        if (wakeLock) wakeLock.release();
    };
  }, []);

  const toggleFullScreen = async () => {
    if (!document.fullscreenElement) {
        try {
            if (mainRef.current) {
                await mainRef.current.requestFullscreen();
                // Attempt to lock orientation to landscape on mobile
                if (screen.orientation && 'lock' in screen.orientation) {
                    try {
                        await (screen.orientation as any).lock('landscape');
                    } catch (e) {
                        // Ignore errors (not supported or denied)
                    }
                }
            }
        } catch (err) {
            console.error("Error entering full screen:", err);
        }
    } else {
        if (document.exitFullscreen) {
            await document.exitFullscreen();
            // Unlock orientation
            if (screen.orientation && 'unlock' in screen.orientation) {
                try {
                    (screen.orientation as any).unlock();
                } catch (e) {}
            }
        }
    }
  };

  // Persist state changes to localStorage
  useEffect(() => {
    localStorage.setItem('matlab-diff-leftSlots', JSON.stringify(leftSlots));
  }, [leftSlots]);

  useEffect(() => {
    localStorage.setItem('matlab-diff-rightSlots', JSON.stringify(rightSlots));
  }, [rightSlots]);

  useEffect(() => {
    localStorage.setItem('matlab-diff-activeLeftSlot', activeLeftSlot.toString());
  }, [activeLeftSlot]);

  useEffect(() => {
    localStorage.setItem('matlab-diff-activeRightSlot', activeRightSlot.toString());
  }, [activeRightSlot]);

  useEffect(() => {
    localStorage.setItem('matlab-diff-themeMode', themeMode);
  }, [themeMode]);

  // Custom highlighting function for the editor
  const highlightCode = (code: string) => (
    Prism.highlight(code, language === 'python' ? Prism.languages.python : Prism.languages.matlab, language)
  );

  const updateLeftCode = (newCode: string) => {
    const newSlots = [...leftSlots];
    newSlots[activeLeftSlot] = newCode;
    setLeftSlots(newSlots);
  };

  const updateRightCode = (newCode: string) => {
    const newSlots = [...rightSlots];
    newSlots[activeRightSlot] = newCode;
    setRightSlots(newSlots);
  };

  const addSlot = (side: 'left' | 'right') => {
    if (side === 'left') {
      if (leftSlots.length < 5) {
        setLeftSlots([...leftSlots, '']);
        setActiveLeftSlot(leftSlots.length);
      }
    } else {
      if (rightSlots.length < 5) {
        setRightSlots([...rightSlots, '']);
        setActiveRightSlot(rightSlots.length);
      }
    }
  };

  const removeSlot = (side: 'left' | 'right', index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (side === 'left') {
      if (leftSlots.length > 1) {
        const newSlots = leftSlots.filter((_, i) => i !== index);
        setLeftSlots(newSlots);
        if (activeLeftSlot >= index && activeLeftSlot > 0) {
          setActiveLeftSlot(activeLeftSlot - 1);
        } else if (activeLeftSlot >= newSlots.length) {
          setActiveLeftSlot(newSlots.length - 1);
        }
      } else {
        // If only one slot, just clear it
        updateLeftCode('');
      }
    } else {
      if (rightSlots.length > 1) {
        const newSlots = rightSlots.filter((_, i) => i !== index);
        setRightSlots(newSlots);
        if (activeRightSlot >= index && activeRightSlot > 0) {
          setActiveRightSlot(activeRightSlot - 1);
        } else if (activeRightSlot >= newSlots.length) {
          setActiveRightSlot(newSlots.length - 1);
        }
      } else {
        updateRightCode('');
      }
    }
  };

  const stripComments = (code: string) => {
    // First remove full-line comments including the newline to avoid blank lines
    // Then remove inline comments
    if (language === 'python') {
        return code
          .replace(/^\s*#.*(\r?\n|$)/gm, '')
          .replace(/#.*$/gm, '');
    }
    return code
      .replace(/^\s*%.*(\r?\n|$)/gm, '')
      .replace(/%.*$/gm, '');
  };

  const calculateDiff = useCallback(() => {
    if (!currentLeftCode && !currentRightCode) {
      setDiffResult(null);
      return;
    }
    
    // Always diff the original code to preserve line numbers
    const diff = diffLines(currentLeftCode, currentRightCode);
    setDiffResult(diff);
  }, [currentLeftCode, currentRightCode]);

  // Auto-recalculate diff when showComments changes if we are already viewing diff
  useEffect(() => {
    if (activeTab === 'diff') {
      calculateDiff();
    }
  }, [showComments, calculateDiff, activeTab]);

  const handleCompare = () => {
    calculateDiff();
    setActiveTab('diff');
  };

  const swapCode = () => {
    const temp = currentLeftCode;
    updateLeftCode(currentRightCode);
    updateRightCode(temp);
  };

  const loadSample = () => {
    if (language === 'matlab') {
      updateLeftCode(`% Sample MATLAB Code A
x = 0:0.1:10;
y = sin(x);
plot(x, y);
title('Sine Wave');
xlabel('Time');
ylabel('Amplitude');`);
      updateRightCode(`% Sample MATLAB Code B
x = 0:0.1:10;
y = cos(x); % Changed to cosine
plot(x, y, 'r--'); % Added style
title('Cosine Wave'); % Changed title
xlabel('Time (s)'); % Changed label
% ylabel('Amplitude'); % Removed label`);
    } else {
      updateLeftCode(`# Sample Python Code A
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 10, 100)
y = np.sin(x)
plt.plot(x, y)
plt.title('Sine Wave')
plt.xlabel('Time')
plt.ylabel('Amplitude')
plt.show()`);
      updateRightCode(`# Sample Python Code B
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 10, 100)
y = np.cos(x) # Changed to cosine
plt.plot(x, y, 'r--') # Added style
plt.title('Cosine Wave') # Changed title
plt.xlabel('Time (s)') # Changed label
# plt.ylabel('Amplitude') # Removed label
plt.show()`);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  // Helper to render a block of text with character highlighting
  const renderCharDiff = (oldText: string, newText: string) => {
    if (diffHighlightMode === 'line') {
        return { oldElements: [oldText], newElements: [newText] };
    }

    const changes = diffHighlightMode === 'word' 
        ? diffWords(oldText, newText)
        : diffChars(oldText, newText);
    
    const oldElements: React.ReactNode[] = [];
    const newElements: React.ReactNode[] = [];

    changes.forEach((part, i) => {
      const isWhitespace = !part.value.trim();

      if (!part.added) {
        oldElements.push(
          <span 
            key={`old-${i}`} 
            className={(part.removed && !isWhitespace) ? cn("font-bold border-b-2", currentTheme.diffCharRemovedBg, currentTheme.diffRemovedText, currentTheme.diffCharRemovedBorder) : ""}
          >
            {part.value}
          </span>
        );
      }
      
      if (!part.removed) {
        newElements.push(
          <span 
            key={`new-${i}`} 
            className={(part.added && !isWhitespace) ? cn("font-bold border-b-2", currentTheme.diffCharAddedBg, currentTheme.diffAddedText, currentTheme.diffCharAddedBorder) : ""}
          >
            {part.value}
          </span>
        );
      }
    });

    return { oldElements, newElements };
  };

  const renderDiffContent = () => {
    if (!diffResult) {
      return (
        <div className={cn("flex flex-col items-center justify-center h-64 gap-2", currentTheme.textMuted)}>
          <FileDiff size={48} className="opacity-20" />
          <p>No comparison generated yet.</p>
        </div>
      );
    }

    const elements: React.ReactNode[] = [];
    let oldLineCount = 1;
    let newLineCount = 1;

    const processLine = (line: string) => {
        if (showComments) return line;
        if (language === 'python') {
            return line.replace(/#.*$/, '');
        }
        return line.replace(/%.*$/, '');
    };

    const isEmpty = (line: string) => {
        return !line.trim();
    };

    const getVisibleLines = (lines: string[], startLineNum: number) => {
        return lines.map((line, idx) => ({
            line,
            processed: processLine(line),
            lineNum: startLineNum + idx
        })).filter(item => showComments || !isEmpty(item.processed));
    };

    const addSeparatorIfNeeded = (startIdx: number, key: string) => {
        if (elements.length > startIdx && startIdx > 0) {
            elements.splice(startIdx, 0, 
                <div key={`sep-${key}`} className={cn("h-2 border-y", currentTheme.bgMain, currentTheme.border)}></div>
            );
        }
    };
    
    for (let i = 0; i < diffResult.length; i++) {
      const startLength = elements.length;
      const part = diffResult[i];
      const nextPart = diffResult[i + 1];

      // Check for modification pair (Removed followed immediately by Added)
      if (part.removed && nextPart && nextPart.added) {
        const removedLines = part.value.replace(/\r?\n$/, '').split(/\r?\n/);
        const addedLines = nextPart.value.replace(/\r?\n$/, '').split(/\r?\n/);

        // Check for whitespace-only difference
        const cleanOld = part.value.replace(/\s+/g, '');
        const cleanNew = nextPart.value.replace(/\s+/g, '');

        // Check for comment-only difference (if comments are hidden)
        let isIgnoredDiff = cleanOld === cleanNew;
        if (!isIgnoredDiff && !showComments) {
            const strippedOld = removedLines.map(l => processLine(l).replace(/\s+/g, '')).join('');
            const strippedNew = addedLines.map(l => processLine(l).replace(/\s+/g, '')).join('');
            if (strippedOld === strippedNew) {
                isIgnoredDiff = true;
            }
        }

        if (isIgnoredDiff) {
            if (!showOnlyChanges) {
                addedLines.forEach((line, lineIndex) => {
                    const currentOld = lineIndex < removedLines.length ? oldLineCount + lineIndex : undefined;
                    const currentNew = newLineCount + lineIndex;
                    
                    const processedLine = processLine(line);
                    if (!showComments && isEmpty(processedLine)) {
                        // Skip rendering empty lines when comments are hidden
                        return;
                    }

                    elements.push(
                      <div 
                        key={`ignored-${i}-${lineIndex}`} 
                        className={cn("flex border-b last:border-0", currentTheme.diffBorder, currentTheme.hoverBg, currentTheme.textSec)}
                      >
                        {showLineNumbers && (
                            <>
                                <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                    {currentOld}
                                </div>
                                <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                    {currentNew}
                                </div>
                            </>
                        )}
                        <div className="flex-1 flex px-1 py-0.5 min-w-0">
                            <span className={cn("select-none opacity-50 w-3 shrink-0 text-right mr-1 font-mono text-xs pt-0.5", currentTheme.textMuted)}>  </span>
                            <span className={cn("w-full font-mono text-sm leading-5", showLineNumbers ? "whitespace-pre" : "whitespace-pre-wrap break-all")}>{processedLine}</span>
                        </div>
                      </div>
                    );
                });
            }

            addSeparatorIfNeeded(startLength, `ignored-${i}`);
            oldLineCount += removedLines.length;
            newLineCount += addedLines.length;
            i++; 
            continue;
        }
        
        if (!blockView) {
            // Interleaved Mode
            const maxLines = Math.max(removedLines.length, addedLines.length);

            for (let k = 0; k < maxLines; k++) {
                const oldLine = removedLines[k];
                const newLine = addedLines[k];
                
                const oldProcessed = oldLine !== undefined ? processLine(oldLine) : undefined;
                const newProcessed = newLine !== undefined ? processLine(newLine) : undefined;
                
                const showOld = oldLine !== undefined && (showComments || !isEmpty(oldProcessed!));
                const showNew = newLine !== undefined && (showComments || !isEmpty(newProcessed!));
                
                if (!showOld && !showNew) continue;
                
                // Hide identical lines in Interleaved Mode
                if (oldProcessed !== undefined && newProcessed !== undefined && oldProcessed.trim() === newProcessed.trim()) {
                    continue;
                }
                
                const currentOldLineNum = oldLine !== undefined ? oldLineCount + k : undefined;
                const currentNewLineNum = newLine !== undefined ? newLineCount + k : undefined;

                if (showOld && showNew) {
                    const { oldElements, newElements } = renderCharDiff(oldProcessed!, newProcessed!);
                    elements.push(
                        <div key={`mod-pair-${i}-${k}`} className={cn("flex border-b last:border-0", currentTheme.diffBorder, currentTheme.hoverBg)}>
                            {/* Line Numbers */}
                            {showLineNumbers && (
                                <>
                                    <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                        {currentOldLineNum}
                                    </div>
                                    <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                        {currentNewLineNum}
                                    </div>
                                </>
                            )}
                            
                            {/* Content */}
                            <div className="flex-1 flex flex-col min-w-0">
                                <div className={cn("flex px-1 py-0.5 group", currentTheme.diffRemovedBg)}>
                                    <span className={cn("select-none opacity-50 w-3 shrink-0 text-right mr-1 font-mono text-xs pt-0.5", currentTheme.diffRemovedText)}>-</span>
                                    <span className={cn("w-full decoration-red-900/30 font-mono text-sm leading-5", currentTheme.diffRemovedText, showLineNumbers ? "whitespace-pre" : "whitespace-pre-wrap break-all")}>
                                        {oldElements}
                                    </span>
                                </div>
                                <div className={cn("flex px-1 py-0.5 group", currentTheme.diffAddedBg)}>
                                    <span className={cn("select-none opacity-50 w-3 shrink-0 text-right mr-1 font-mono text-xs pt-0.5", currentTheme.diffAddedText)}>+</span>
                                    <span className={cn("w-full font-mono text-sm leading-5", currentTheme.diffAddedText, showLineNumbers ? "whitespace-pre" : "whitespace-pre-wrap break-all")}>
                                        {newElements}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                } else if (showOld) {
                    // Only old line (deletion)
                    elements.push(
                        <div key={`mod-old-${i}-${k}`} className={cn("flex border-b last:border-0", currentTheme.diffBorder, currentTheme.hoverBg)}>
                             {showLineNumbers && (
                                <>
                                    <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                        {currentOldLineNum}
                                    </div>
                                    <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                    </div>
                                </>
                             )}
                            <div className={cn("flex-1 flex px-1 py-0.5 group min-w-0", currentTheme.diffRemovedBg)}>
                                <span className={cn("select-none opacity-50 w-3 shrink-0 text-right mr-1 font-mono text-xs pt-0.5", currentTheme.diffRemovedText)}>-</span>
                                <span className={cn("w-full decoration-red-900/30 font-mono text-sm leading-5", currentTheme.diffRemovedText, showLineNumbers ? "whitespace-pre" : "whitespace-pre-wrap break-all")}>
                                    {oldProcessed}
                                </span>
                            </div>
                        </div>
                    );
                } else if (showNew) {
                    // Only new line (addition)
                    elements.push(
                        <div key={`mod-new-${i}-${k}`} className={cn("flex border-b last:border-0", currentTheme.diffBorder, currentTheme.hoverBg)}>
                             {showLineNumbers && (
                                <>
                                    <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                    </div>
                                    <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                        {currentNewLineNum}
                                    </div>
                                </>
                             )}
                            <div className={cn("flex-1 flex px-1 py-0.5 group min-w-0", currentTheme.diffAddedBg)}>
                                <span className={cn("select-none opacity-50 w-3 shrink-0 text-right mr-1 font-mono text-xs pt-0.5", currentTheme.diffAddedText)}>+</span>
                                <span className={cn("w-full font-mono text-sm leading-5", currentTheme.diffAddedText, showLineNumbers ? "whitespace-pre" : "whitespace-pre-wrap break-all")}>
                                    {newProcessed}
                                </span>
                            </div>
                        </div>
                    );
                }
            }
        } else {
            // Block Mode
            const visibleOld = getVisibleLines(removedLines, oldLineCount);
            const visibleNew = getVisibleLines(addedLines, newLineCount);
            
            const oldText = visibleOld.map(v => v.processed).join('\n');
            const newText = visibleNew.map(v => v.processed).join('\n');
            
            const { oldElements, newElements } = renderCharDiff(oldText, newText);
            
            // Render Removed Block
            if (visibleOld.length > 0) {
                elements.push(
                  <div key={`mod-old-block-${i}`} className={cn("flex border-b last:border-0", currentTheme.diffBorder, currentTheme.hoverBg)}>
                    {showLineNumbers && (
                        <>
                            <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                {visibleOld.map((v, idx) => <div key={idx}>{v.lineNum}</div>)}
                            </div>
                            <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                {visibleOld.map((v, idx) => <div key={idx}>&nbsp;</div>)}
                            </div>
                        </>
                    )}
                    <div className={cn("flex-1 flex px-1 py-0.5 group min-w-0", currentTheme.diffRemovedBg)}>
                        <span className={cn("select-none opacity-50 w-3 shrink-0 text-right mr-1 font-mono text-xs pt-0.5", currentTheme.diffRemovedText)}>-</span>
                        <span className={cn("w-full decoration-red-900/30 font-mono text-sm leading-5", currentTheme.diffRemovedText, showLineNumbers ? "whitespace-pre" : "whitespace-pre-wrap break-all")}>
                          {oldElements}
                        </span>
                    </div>
                  </div>
                );
            }

            // Render Added Block
            if (visibleNew.length > 0) {
                elements.push(
                  <div key={`mod-new-block-${i}`} className={cn("flex border-b last:border-0", currentTheme.diffBorder, currentTheme.hoverBg)}>
                    {showLineNumbers && (
                        <>
                            <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                {visibleNew.map((v, idx) => <div key={idx}>&nbsp;</div>)}
                            </div>
                            <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                                {visibleNew.map((v, idx) => <div key={idx}>{v.lineNum}</div>)}
                            </div>
                        </>
                    )}
                    <div className={cn("flex-1 flex px-1 py-0.5 group min-w-0", currentTheme.diffAddedBg)}>
                        <span className={cn("select-none opacity-50 w-3 shrink-0 text-right mr-1 font-mono text-xs pt-0.5", currentTheme.diffAddedText)}>+</span>
                        <span className={cn("w-full font-mono text-sm leading-5", currentTheme.diffAddedText, showLineNumbers ? "whitespace-pre" : "whitespace-pre-wrap break-all")}>
                          {newElements}
                        </span>
                    </div>
                  </div>
                );
            }
        }
        
        addSeparatorIfNeeded(startLength, `mod-${i}`);
        oldLineCount += removedLines.length;
        newLineCount += addedLines.length;
        i++; // Skip next part since we handled it
      } else {
        // Standard single block (Added, Removed, or Unchanged)
        const lines = part.value.replace(/\n$/, '').split('\n');
        
        if (showOnlyChanges && !part.added && !part.removed) {
            oldLineCount += lines.length;
            newLineCount += lines.length;
            continue;
        }

        const colorClass = part.added 
          ? cn(currentTheme.diffAddedBg, currentTheme.diffAddedText)
          : part.removed 
            ? cn(currentTheme.diffRemovedBg, currentTheme.diffRemovedText, "decoration-red-900/30")
            : currentTheme.textSec;

        const prefix = part.added ? '+ ' : part.removed ? '- ' : '  ';
        const prefixColor = part.added ? currentTheme.diffAddedText : part.removed ? currentTheme.diffRemovedText : currentTheme.textMuted;
        
        lines.forEach((line, lineIndex) => {
             let content: React.ReactNode = processLine(line);
             
             if (!showComments && isEmpty(content as string)) {
                 // Skip rendering empty lines when comments are hidden
                 return;
             }

             if (!part.added && !part.removed) {
                // No syntax highlighting in comparison view as requested
             }

             const currentOld = !part.added ? oldLineCount + lineIndex : undefined;
             const currentNew = !part.removed ? newLineCount + lineIndex : undefined;

             elements.push(
              <div 
                key={`block-${i}-${lineIndex}`} 
                className={cn("flex border-b last:border-0", currentTheme.diffBorder, currentTheme.hoverBg, colorClass)}
              >
                {showLineNumbers && (
                    <>
                        <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                            {currentOld}
                        </div>
                        <div className={cn("w-6 shrink-0 border-r text-right pr-1 py-0.5 text-[10px] font-mono select-none leading-5", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}>
                            {currentNew}
                        </div>
                    </>
                )}
                <div className="flex-1 flex px-1 py-0.5 min-w-0">
                    <span className={cn("select-none opacity-50 w-3 shrink-0 text-right mr-1 font-mono text-xs pt-0.5", prefixColor)}>{prefix}</span>
                    <span className={cn("w-full font-mono text-sm leading-5", showLineNumbers ? "whitespace-pre" : "whitespace-pre-wrap break-all")}>{content}</span>
                </div>
              </div>
            );
        });
        
        addSeparatorIfNeeded(startLength, `block-${i}`);
        if (!part.added) oldLineCount += lines.length;
        if (!part.removed) newLineCount += lines.length;
      }
    }
    
    if (elements.length === 0 && diffResult.length > 0) {
        return (
            <div className={cn("flex flex-col items-center justify-center h-64 gap-2", currentTheme.textMuted)}>
              <p>No changes found to display.</p>
            </div>
        );
    }
    
    return <div className={cn("divide-y divide-slate-100/0", currentTheme.bgCard)}>{elements}</div>;
  };

  return (
    <div className={cn("min-h-screen flex flex-col font-sans transition-all duration-300", currentTheme.bgMain, currentTheme.textMain, themeMode === 'eye' && "contrast-[0.95] saturate-[0.8]")}>
      <style>{`
        .code-editor-nowrap pre,
        .code-editor-nowrap code {
          white-space: pre !important;
        }
        ${themeMode === 'dark' ? `
        /* Dark Mode Prism Overrides */
        code[class*="language-"],
        pre[class*="language-"] {
            color: #f8f8f2;
            text-shadow: 0 1px rgba(0, 0, 0, 0.3);
            font-family: Consolas, Monaco, 'Andale Mono', 'Ubuntu Mono', monospace;
            text-align: left;
            white-space: pre;
            word-spacing: normal;
            word-break: normal;
            word-wrap: normal;
            line-height: 1.5;
            tab-size: 4;
            hyphens: none;
        }
        .token.comment,
        .token.prolog,
        .token.doctype,
        .token.cdata {
            color: #6272a4;
        }
        .token.punctuation {
            color: #f8f8f2;
        }
        .token.namespace {
            opacity: .7;
        }
        .token.property,
        .token.tag,
        .token.constant,
        .token.symbol,
        .token.deleted {
            color: #ff79c6;
        }
        .token.boolean,
        .token.number {
            color: #bd93f9;
        }
        .token.selector,
        .token.attr-name,
        .token.string,
        .token.char,
        .token.builtin,
        .token.inserted {
            color: #f1fa8c;
        }
        .token.operator,
        .token.entity,
        .token.url,
        .language-css .token.string,
        .style .token.string,
        .variable {
            color: #f8f8f2;
        }
        .token.atrule,
        .token.attr-value,
        .token.function,
        .token.class-name {
            color: #50fa7b;
        }
        .token.keyword {
            color: #8be9fd;
        }
        .token.regex,
        .token.important {
            color: #ffb86c;
        }
        .token.important,
        .token.bold {
            font-weight: bold;
        }
        .token.italic {
            font-style: italic;
        }
        .token.entity {
            cursor: help;
        }
        ` : ''}
      `}</style>
      
      <div className={cn("sticky top-0 z-20", currentTheme.bgMain)}>
      {/* Header */}
      <header className={cn("shadow-sm flex flex-col", currentTheme.bgHeader)}>
        <div className={cn("h-6 w-full", currentTheme.bgHeader)}></div>
        <div className={cn("border-b px-4 py-3 flex items-center justify-between", currentTheme.border, currentTheme.bgHeader)}>
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded-lg text-white">
                <FileDiff size={20} />
              </div>
              <h1 className={cn("font-bold text-lg tracking-tight", currentTheme.textMain)}>Matlab Diff</h1>
            </div>
            <div className={cn("text-xs font-medium", currentTheme.textMuted)}>
                Copyright(C) 2026 by Gxjr
            </div>
        </div>
      </header>

      {/* Mobile/Tablet Tabs for View Switching */}
      <div className={cn("flex flex-col gap-2 w-full max-w-4xl mx-auto px-2 pt-2 pb-1", isFullScreen && "hidden")}>
          <div className="flex gap-2 w-full">
            <button
                onClick={handleCompare}
                className="bg-blue-600 text-white shadow-sm hover:bg-blue-700 w-16 rounded-xl text-sm font-bold transition-all active:scale-95 shrink-0"
            >
                Diff
            </button>
            <div className={cn("flex p-1 rounded-xl flex-1", currentTheme.tabBg)}>
                <button
                onClick={() => setActiveTab('input')}
                className={cn(
                    "flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200",
                    activeTab === 'input' 
                    ? cn(currentTheme.activeTabBg, currentTheme.activeTabText, "shadow-sm")
                    : currentTheme.inactiveTabText
                )}
                >
                Input Code
                </button>
                <button
                onClick={() => {
                    handleCompare();
                }}
                disabled={!currentLeftCode && !currentRightCode}
                className={cn(
                    "flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200",
                    activeTab === 'diff' 
                    ? cn(currentTheme.activeTabBg, currentTheme.activeTabText, "shadow-sm")
                    : currentTheme.inactiveTabText,
                    (!currentLeftCode && !currentRightCode) && "opacity-50 cursor-not-allowed"
                )}
                >
                Comparison
                </button>
            </div>
          </div>

          {/* Settings Toggles */}
          <div className="flex gap-2 w-full">
             <button
                onClick={() => {
                    const modes: ('light' | 'eye')[] = ['light', 'eye'];
                    const nextIndex = (modes.indexOf(themeMode as 'light' | 'eye') + 1) % modes.length;
                    setThemeMode(modes[nextIndex]);
                }}
                title={`Current: ${themeMode === 'eye' ? 'Eye Protection' : 'Light'} Mode`}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors border",
                  themeMode !== 'light'
                    ? cn(currentTheme.iconBtnActiveBg, currentTheme.iconBtnActiveText, currentTheme.iconBtnActiveBorder)
                    : cn(currentTheme.iconBtnBg, currentTheme.iconBtnText, currentTheme.iconBtnBorder, currentTheme.iconBtnHover)
                )}
              >
                {themeMode === 'light' ? <Sun size={20} /> : <Eye size={20} />}
              </button>

             <button
                onClick={() => setShowLineNumbers(!showLineNumbers)}
                title={showLineNumbers ? "Hide Line Numbers" : "Show Line Numbers"}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors border",
                  showLineNumbers 
                    ? cn(currentTheme.iconBtnActiveBg, currentTheme.iconBtnActiveText, currentTheme.iconBtnActiveBorder)
                    : cn(currentTheme.iconBtnBg, currentTheme.iconBtnText, currentTheme.iconBtnBorder, currentTheme.iconBtnHover)
                )}
              >
                <Hash size={20} />
              </button>

             <button
                onClick={() => setShowComments(!showComments)}
                title={showComments ? "Hide Comments" : "Show Comments"}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors border",
                  showComments 
                    ? cn(currentTheme.iconBtnActiveBg, currentTheme.iconBtnActiveText, currentTheme.iconBtnActiveBorder)
                    : cn(currentTheme.iconBtnBg, currentTheme.iconBtnText, currentTheme.iconBtnBorder, currentTheme.iconBtnHover)
                )}
              >
                {showComments ? <MessageSquare size={20} /> : <MessageSquareOff size={20} />}
              </button>
              
              <button
                onClick={() => setShowOnlyChanges(!showOnlyChanges)}
                title={showOnlyChanges ? "Show Changes Only" : "Show All Lines"}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors border",
                  showOnlyChanges 
                    ? cn(currentTheme.iconBtnActiveBg, currentTheme.iconBtnActiveText, currentTheme.iconBtnActiveBorder)
                    : cn(currentTheme.iconBtnBg, currentTheme.iconBtnText, currentTheme.iconBtnBorder, currentTheme.iconBtnHover)
                )}
              >
                {showOnlyChanges ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>

              <button
                onClick={() => setBlockView(!blockView)}
                title={blockView ? "Switch to Line View" : "Switch to Block View"}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors border",
                  !blockView 
                    ? cn(currentTheme.iconBtnActiveBg, currentTheme.iconBtnActiveText, currentTheme.iconBtnActiveBorder)
                    : cn(currentTheme.iconBtnBg, currentTheme.iconBtnText, currentTheme.iconBtnBorder, currentTheme.iconBtnHover)
                )}
              >
                {blockView ? <Rows size={20} /> : <List size={20} />}
              </button>

             <button
                onClick={() => {
                    const modes: ('word' | 'char')[] = ['word', 'char'];
                    const nextIndex = (modes.indexOf(diffHighlightMode as 'word' | 'char') + 1) % modes.length;
                    setDiffHighlightMode(modes[nextIndex]);
                }}
                title={`Highlight: ${diffHighlightMode === 'word' ? 'Word' : 'Character'}`}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors border",
                  cn(currentTheme.iconBtnBg, currentTheme.iconBtnText, currentTheme.iconBtnBorder, currentTheme.iconBtnHover)
                )}
              >
                {diffHighlightMode === 'char' ? <Type size={20} /> : <FileText size={20} />}
              </button>

             <button 
                onClick={toggleFullScreen}
                className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors border",
                    cn(currentTheme.iconBtnBg, currentTheme.iconBtnText, currentTheme.iconBtnBorder, currentTheme.iconBtnHover)
                )}
                title={isFullScreen ? "Exit Full Screen" : "Full Screen"}
             >
                {isFullScreen ? <Minimize size={20} /> : <Maximize size={20} />}
             </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main 
        ref={mainRef}
        className={cn(
            "flex-1 flex flex-col w-full px-2 pb-2 pt-0 gap-4 transition-all",
            isFullScreen ? cn(currentTheme.bgMain, "overflow-y-auto h-screen") : "w-full max-w-[99%] mx-auto"
        )}
      >

        {/* Floating Exit Full Screen Button */}
        {isFullScreen && (
            <button
                onClick={toggleFullScreen}
                className="fixed bottom-6 right-6 z-50 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full backdrop-blur-sm transition-all shadow-lg"
                title="Exit Full Screen"
            >
                <Minimize size={24} />
            </button>
        )}

        {activeTab === 'input' && (
          <div className="flex-1 flex flex-col gap-0">
            {/* Input Tabs (Original vs Modified) */}
            <div className="flex items-center border-b border-slate-200 mb-0 bg-slate-50/30">
                <button
                  onClick={() => setInputTab('left')}
                  className={cn(
                    "w-40 py-2 text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-2",
                    inputTab === 'left'
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <Code2 size={16} />
                  Original
                </button>
                <button
                  onClick={() => setInputTab('right')}
                  className={cn(
                    "w-40 py-2 text-sm font-semibold border-b-2 transition-colors flex items-center justify-center gap-2",
                    inputTab === 'right'
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <Code2 size={16} />
                  Modified
                </button>
                
                <div className="flex-1 border-b-2 border-transparent"></div>

                <div className="flex items-center gap-1 px-2 border-b-2 border-transparent">
                    <button
                      onClick={() => {
                        if (inputTab === 'left') {
                          updateLeftCode('');
                        } else {
                          updateRightCode('');
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                      title="Clear Input"
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      onClick={() => copyToClipboard(inputTab === 'left' ? currentLeftCode : currentRightCode)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded hover:bg-blue-50 transition-colors"
                      title="Copy"
                    >
                      <Copy size={16} />
                    </button>
                    <div className="w-px h-4 bg-slate-200 mx-1"></div>
                    <button
                      onClick={swapCode}
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded hover:bg-blue-50 transition-colors"
                      title="Swap Content"
                    >
                      <ArrowRightLeft size={16} />
                    </button>
                </div>
            </div>

            <div className={cn("flex-1 relative group flex flex-col border rounded-xl rounded-tl-none rounded-tr-none border-t-0 overflow-hidden shadow-sm mt-0 focus-within:ring-1 focus-within:ring-blue-500/50 transition-all", currentTheme.bgCard, currentTheme.border)}>
              {/* Slot Selector as Tabs */}
              <div className={cn("flex items-center gap-1 px-2 pt-1 border-b bg-slate-50/50", currentTheme.border)}>
                  {(inputTab === 'left' ? leftSlots : rightSlots).map((_, index) => {
                      const isActive = (inputTab === 'left' ? activeLeftSlot : activeRightSlot) === index;
                      return (
                        <div key={index} className="flex items-center group/slot relative">
                            <button
                                onClick={() => inputTab === 'left' ? setActiveLeftSlot(index) : setActiveRightSlot(index)}
                                className={cn(
                                    "px-4 py-2 text-xs font-medium rounded-t-lg border-t border-l border-r transition-all whitespace-nowrap relative top-[1px]",
                                    isActive
                                        ? cn("text-blue-600 z-10 !border-b-0 pb-[9px]", currentTheme.bgCard, currentTheme.border)
                                        : "bg-transparent text-slate-500 border-transparent hover:bg-slate-100 hover:text-slate-700"
                                )}
                            >
                                Slot {index + 1}
                            </button>
                            {/* Delete button */}
                            {(inputTab === 'left' ? leftSlots.length : rightSlots.length) > 1 && (
                                 <button
                                    onClick={(e) => removeSlot(inputTab, index, e)}
                                    className={cn(
                                        "absolute right-1 top-1/2 -translate-y-1/2 p-0.5 text-slate-300 hover:text-red-500 rounded-full hover:bg-red-50 opacity-0 group-hover/slot:opacity-100 transition-all z-20",
                                        isActive && "opacity-100"
                                    )}
                                    title="Remove Slot"
                                 >
                                    <X size={10} />
                                 </button>
                            )}
                        </div>
                      );
                  })}
                  {(inputTab === 'left' ? leftSlots.length : rightSlots.length) < 5 && (
                      <button
                          onClick={() => addSlot(inputTab)}
                          className="ml-1 p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Add Slot"
                      >
                          <Plus size={14} />
                      </button>
                  )}
              </div>

              <div className="flex-1 overflow-auto min-h-[400px] relative flex">
                 {showLineNumbers && (
                     <div 
                        className={cn("border-r text-right font-mono text-sm select-none min-h-full sticky left-0 z-10", currentTheme.bgMain, currentTheme.border, currentTheme.textMuted)}
                        style={{ 
                            fontFamily: '"JetBrains Mono", monospace', 
                            fontSize: 14, 
                            lineHeight: '21px',
                            paddingTop: 16,
                            paddingBottom: 16,
                            minWidth: '1.5rem',
                            paddingRight: '0.25rem'
                        }}
                     >
                        {Array.from({ length: Math.max(1, (showComments ? (inputTab === 'left' ? currentLeftCode : currentRightCode) || '' : stripComments((inputTab === 'left' ? currentLeftCode : currentRightCode) || '')).split('\n').length) }).map((_, i) => (
                            <div key={i}>{i + 1}</div>
                        ))}
                     </div>
                 )}
                 <Editor
                  value={showComments ? (inputTab === 'left' ? currentLeftCode : currentRightCode) || '' : stripComments((inputTab === 'left' ? currentLeftCode : currentRightCode) || '')}
                  onValueChange={(code) => inputTab === 'left' ? updateLeftCode(code) : updateRightCode(code)}
                  highlight={highlightCode}
                  padding={16}
                  placeholder={`Paste your ${inputTab === 'left' ? 'original' : 'modified'} ${language === 'python' ? 'Python' : 'MATLAB'} code here (Slot ${(inputTab === 'left' ? activeLeftSlot : activeRightSlot) + 1})...`}
                  className={cn(
                    "font-mono text-sm min-h-full flex-1",
                    showLineNumbers ? "code-editor-nowrap !whitespace-pre" : "whitespace-pre-wrap"
                  )}
                  textareaClassName={cn(
                    "focus:outline-none",
                    showLineNumbers ? "!whitespace-pre" : "whitespace-pre-wrap"
                  )}
                  style={{
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: 14,
                    backgroundColor: 'transparent',
                    minHeight: '100%',
                    lineHeight: '21px',
                    whiteSpace: showLineNumbers ? 'pre' : 'pre-wrap',
                    overflow: 'auto'
                  }}
                />
              </div>
              
            </div>
          </div>
        )}

        {activeTab === 'diff' && (
          <div className={cn("flex-1 border rounded-xl shadow-sm overflow-hidden flex flex-col", currentTheme.bgCard, currentTheme.border)}>
            <div className={cn("border-b px-4 py-2 flex items-center justify-between", currentTheme.bgMain, currentTheme.border)}>
              <span className={cn("text-xs font-semibold uppercase tracking-wider", currentTheme.textMuted)}>Diff Result</span>
              <div className="flex gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className={cn("w-3 h-3 border rounded-sm", currentTheme.diffGutterRemoved, currentTheme.diffBorder)}></span>
                  <span className={currentTheme.textSec}>Removed</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={cn("w-3 h-3 border rounded-sm", currentTheme.diffGutterAdded, currentTheme.diffBorder)}></span>
                  <span className={currentTheme.textSec}>Added</span>
                </div>
              </div>
            </div>
            
            <div className="flex-1 overflow-auto p-0 font-mono text-sm bg-white">
              {renderDiffContent()}
            </div>
          </div>
        )}
      </main>

      {/* Help Modal Removed */}
    </div>
  );
}
