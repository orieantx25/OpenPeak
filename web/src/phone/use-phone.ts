import { createContext, useContext } from 'react'

/** Phones held upright, and phones on their side. Tablets and computers get the wide layout. The same test is in public/theme.js. */
const PHONE = '(max-width:767px),(max-height:500px) and (pointer:coarse)'
export const phoneScreen = () => typeof window === 'undefined' ? null : matchMedia(PHONE)
export const isPhone = () => !!phoneScreen()?.matches
/** Whether the phone layout is on the screen now. The app sets it once the code for that layout has arrived. */
export const PhoneContext = createContext(false)
export const usePhone = () => useContext(PhoneContext)
