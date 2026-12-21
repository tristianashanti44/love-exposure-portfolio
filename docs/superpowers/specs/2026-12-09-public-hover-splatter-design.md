# Public link and button hover splatter

Use the approved control-anchored approach for Love Exposure. On hover, a small irregular crimson blot and scattered droplets appear near the lower edge of the control, expand outward, and fade within about 300 ms. Play the burst once per hover. Keep text and icons readable and leave control positions and click targets fixed.

Apply the effect to the Works, About, and Contact navigation links, the optional homepage CTA, View Projects, and the compact Menu and Close buttons. Keep the burst tight on text links and icon buttons. Allow more spread on primary actions. Use deeper burgundy on red surfaces and brighter crimson over dark artwork.

Use one original transparent WebP as a CSS mask, with scale and opacity keyframes on a decorative layer that ignores pointer events. This follows the selected fixed-origin design and uses the existing stylesheet. The cursor-origin option would reuse GSAP and require pointer-coordinate handling.

Show the animation on hover-capable fine pointers. Preserve the keyboard focus outline and provide static hover feedback under reduced motion. A touch tap activates its control immediately. The Works image previews and the heart cursor retain their existing roles.

Verify one burst per hover, replay on reentry, readability over red and moving imagery, keyboard focus and activation, and first-tap behavior on touch. Confirm that decorative pixels cannot intercept clicks or cause overflow.
