import { useState } from 'react'
import { supabase } from './supabaseClient'

function SignUp() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSignUp = async () => {
    setLoading(true)
    setMessage('')

    const { data, error } = await supabase.auth.signUp({
      email: email,
      password: password,
    })

    if (error) {
      setMessage('Ошибка: ' + error.message)
    } else {
      setMessage('Регистрация прошла! Проверь почту для подтверждения.')
    }

    setLoading(false)
  }

  return (
    <div style={{ maxWidth: 400, margin: '100px auto', textAlign: 'center' }}>
      <h2>Регистрация</h2>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{ display: 'block', margin: '10px auto', padding: 10, width: '100%' }}
      />
      <input
        type="password"
        placeholder="Пароль"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={{ display: 'block', margin: '10px auto', padding: 10, width: '100%' }}
      />
      <button
        onClick={handleSignUp}
        disabled={loading}
        style={{ padding: '10px 30px', cursor: 'pointer' }}
      >
        {loading ? 'Загрузка...' : 'Зарегистрироваться'}
      </button>
      <p style={{ marginTop: 20, color: message.includes('Ошибка') ? 'red' : 'green' }}>
        {message}
      </p>
    </div>
  )
}

export default SignUp