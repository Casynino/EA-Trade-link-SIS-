"use client"

import { Scene } from "./scene"

/**
 * The sign-in page's background: the same live city as the home banner. On a phone the name, the greeting and the
 * two links sit across the whole top, so the towers are kept below them; on a wide screen the words are in the
 * middle and the towers stand beside them, so the whole city shows, down to the university and the port.
 */
export function GateScene() {
  return <Scene className="gate-film" clear={() => (window.innerHeight > window.innerWidth * 1.15 ? 250 : 0)} />
}
