import React, { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';

export default function CodeMirrorEditor({ value, onChange, language = 'javascript', className = 'h-72 text-sm' }) {
  const editorRef = useRef(null);
  const viewRef = useRef(null);

  useEffect(() => {
    if (!editorRef.current) return;

    const langExt = String(language).toLowerCase() === 'python' ? python() : javascript();
    const startState = EditorState.create({
      doc: value || '',
      extensions: [
        lineNumbers(),
        langExt,
        oneDark,
        EditorView.lineWrapping,
        keymap.of(defaultKeymap),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && onChange) {
            onChange(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state: startState,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
    };
  }, [language]);

  // Synchronize document when `value` prop changes externally (e.g. quest selection or reset)
  useEffect(() => {
    if (viewRef.current && value !== undefined) {
      const currentDoc = viewRef.current.state.doc.toString();
      if (currentDoc !== value) {
        viewRef.current.dispatch({
          changes: { from: 0, to: currentDoc.length, insert: value || '' }
        });
      }
    }
  }, [value]);

  return (
    <div
      className={`w-full bg-slate-950 border border-slate-700/80 rounded-lg overflow-hidden font-mono shadow-inner ${className}`}
      ref={editorRef}
    />
  );
}
