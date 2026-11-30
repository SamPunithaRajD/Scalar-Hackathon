import { createContext, useContext } from 'react'
import { MotionConfig, useReducedMotion } from 'motion/react'

const CalmContext = createContext(false)

export function MotionPreference({ calm = false, children }) {
  const system = useReducedMotion()
  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
      <CalmContext.Provider value={calm || Boolean(system)}>{children}</CalmContext.Provider>
    </MotionConfig>
  )
}

export function useCalm() {
  return useContext(CalmContext)
}
