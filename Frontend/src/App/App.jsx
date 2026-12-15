import { useEffect, useMemo, useRef, useState } from 'react'
import '../App/App.css'
import { Editor } from '@monaco-editor/react'
import { MonacoBinding } from 'y-monaco'
import * as Y from 'yjs'
import { SocketIOProvider } from 'y-socket.io'

const App = () => {
  const [username, setUsername] = useState(() => {
    return new URLSearchParams(window.location.search).get("username") || ""
  })
  const [users, setUsers] = useState([])

  const editorRef = useRef(null)
  const [editor, setEditor] = useState(null)
  const ydoc = useMemo(() => new Y.Doc(), [])
  const yText = useMemo(() => ydoc.getText('monaco'), [ydoc])

  useEffect(() => {
    if (!username || !editor) return

    const model = editor.getModel()
    if (!model) return

    const provider = new SocketIOProvider("/", "monaco", ydoc, {
      autoConnect: true,
    })

    const updateUsers = () => {
      const states = Array.from(provider.awareness.getStates().values())
      setUsers(
        states
          .filter((state) => state?.user?.username)
          .map((state) => state.user)
      )
    }

    provider.awareness.on("change", updateUsers)
    provider.awareness.setLocalStateField("user", { username })

    const handleBeforeUnload = () => {
      provider.awareness.setLocalStateField("user", null)
    }
    window.addEventListener("beforeunload", handleBeforeUnload)

    const monacoBinding = new MonacoBinding(
      yText,
      model,
      new Set([editor]),
      provider.awareness
    )

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload)
      provider.awareness.off("change", updateUsers)
      monacoBinding.destroy()
      provider.destroy()
    }
  }, [editor, username, ydoc, yText])

  const handleMount = (mountedEditor) => {
    editorRef.current = mountedEditor
    setEditor(mountedEditor)
  }

  const handleJoin = (e) => {
    e.preventDefault()
    const trimmed = e.target.username.value.trim()
    if (!trimmed) return
    setUsername(trimmed)
    window.history.pushState({}, "", "?username=" + encodeURIComponent(trimmed))
  }

  if (!username) {
    return (
      <main className='h-screen w-full bg-gray-950 flex gap-3 p-3 justify-center items-center'>
        <form
          onSubmit={handleJoin}
          className='flex flex-col gap-4'>
          <input type="text" placeholder='enter your username' className='p-2 rounded-lg bg-amber-50 text-gray-950 font-bold' name='username' />
          <button className='p-2 rounded-lg bg-amber-50 text-gray-950 font-bold' >join </button>
        </form>
      </main>
    )
  }

  return (
    <main className='h-screen w-full bg-gray-950 flex gap-3 p-3 '>
      <aside className='h-full w-1/5 bg-amber-200 rounded-xl'>
        <h2 className='text-2xl font-bold p-4 border-b border-gray-300'>Users</h2>
        <ul className='p-4'>
          {users.map((user, index) => (
            <li key={index} className='p-2 bg-gray-800 text-white rounded mb-2'>{user.username}</li>
          ))}
        </ul>
      </aside>
      <section className='h-full w-4/5 bg-indigo-500 rounded-xl overflow-hidden'>
        <Editor height="100%" defaultLanguage="javascript" defaultValue="// some comment" theme="vs-dark" onMount={handleMount} />
      </section>
    </main>
  )
}

export default App