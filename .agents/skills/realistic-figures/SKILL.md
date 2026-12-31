---
name: realistic-figures
description: Make people, crowds and landscapes that look real and still run on a weak phone, with figures rendered beforehand into small pictures. Use it when a game has to look like a realistic ad instead of a toy.
---

# Figures that look real

A web page can't show thousands of detailed bodies. With a camera that hardly moves it doesn't have to: render the figures beforehand, draw them as flat cards.

1. **The body:** a free one with a licence that lets us pass it on (CC0). Read the licence of exactly that file and note source and author in `CREDITS.md`.
   The first figures began with "Body Male - Realistic" from Blender's Human Base Meshes.
2. **Make it ours:** clothes, tears, colours, face, stance. No figure from an ad.
3. **Render** with Blender without a window (`blender -b --factory-startup --disable-autoexec file.blend -P script.py -- arguments`): the angle of the game's camera, one
   warm sun, clear background. Eight moments of running, four of falling, a few different figures, so that no two rows are alike.
4. **Pack** them into one sheet, WebP: about 128x144 for one in a crowd, 256x288 for the player's own. A whole scene needed 0.3 MB.
5. **Draw** each kind with one call (instanced cards in Three.js), everyone at another moment and slightly another size and shade.
6. **What makes it real** is the light: long soft shadows in one direction, dark between the bodies, colours a little dull, glow only where something shoots.
   Ground, walls and water can be rendered once as pictures as well.
7. **Measure** with the processor slowed 6 times and the full crowd. Too slow: fewer figures far away, not a poorer look near the player.

Blender and the raw files stay outside the repo; the scripts and the finished sheets go in, so that the next one can change them.
Rendering takes all processors it gets. Give it two, and none while a test runs that measures time.
Close up a card can't turn. Use a real model for what the player looks at from all sides.
