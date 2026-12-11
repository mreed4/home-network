import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'

function useAddPersonForm() {
  const { peopleError, canEditPeople, addPerson } = useNetworkContext()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = addPerson(name)
    setError(result)
    if (!result) setName('')
  }

  return { name, setName, error: peopleError || error, canEditPeople, handleSubmit }
}

export default useAddPersonForm
