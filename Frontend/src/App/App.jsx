import { useEffect, useMemo, useRef, useState } from 'react'
import '../App/App.css'
import { Editor } from '@monaco-editor/react'
import { MonacoBinding } from 'y-monaco'
import * as Y from 'yjs'
import { SocketIOProvider } from 'y-socket.io'

const App = () => {
  const editorRef = useRef(null)
  const [editor, setEditor] = useState(null)
  const ydoc = useMemo(() => new Y.Doc(), [])
  const yText = useMemo(() => ydoc.getText('monaco'), [ydoc])

  useEffect(() => {
    if (!editor) return

    const model = editor.getModel()
    if (!model) return

    const provider = new SocketIOProvider("http://localhost:3000", "monaco", ydoc, {
      autoConnect: true,
    })
    const monacoBinding = new MonacoBinding(
      yText,
      model,
      new Set([editor]),
      provider.awareness
    )

    return () => {
      monacoBinding.destroy()
      provider.destroy()
    }
  }, [editor, ydoc, yText])

  const handleMount = (mountedEditor) => {
    editorRef.current = mountedEditor
    setEditor(mountedEditor)
  }

  return (
    <main className='h-screen w-full bg-gray-950 flex gap-3 p-3 '>
      <aside className='h-full w-2/5 bg-amber-200 rounded-xl'></aside>
      <section className='h-full w-3/5 bg-indigo-500 rounded-xl overflow-hidden'>
        <Editor height="100%" defaultLanguage="javascript" defaultValue="// some comment" theme="vs-dark" onMount={handleMount}/>
      </section>
    </main>
  )
}

export default App