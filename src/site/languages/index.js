import en from './en.js'
import fr from './fr.js'

/* The keys are standard language codes. They appear in the address (/fr/resume) and in the switch (FR).
   The first one is the default: it has no prefix (/resume), and visitors who read none of these get it. */
export const LANGUAGES = { en, fr }
export const DEFAULT = Object.keys(LANGUAGES)[0]
