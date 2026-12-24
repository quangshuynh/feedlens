# Sample artwork

Every thumbnail, avatar and still bundled with FeedLens is drawn by the code in this folder. There
are no photos, stock images, downloads or image generators involved, so the results can be shipped
and changed freely. The channels, brands and people shown are fictional.

## Regenerating

```sh
npx playwright install chromium     # once
node scripts/art/render.mjs         # everything, into src/samples/art
```

Name categories or single images to render less, and add `--draft` for quick, noisy previews:

```sh
node scripts/art/render.mjs gaming essays/empty-chair
node scripts/art/render.mjs --draft --out node_modules/.art --sheet node_modules/.art/gaming gaming
```

| Option             | Effect                                                                         |
| ------------------ | ------------------------------------------------------------------------------ |
| `--draft`          | About a tenth of the samples                                                   |
| `--out <dir>`      | Writes somewhere other than `src/samples/art`                                  |
| `--sheet <path>`   | Also writes `<path>-full.jpg` and `<path>-small.jpg` (168px) contact sheets    |
| `--sheet-only`     | Builds the sheets from images that already exist in the output folder          |
| `--jobs <n>`       | Images rendered at the same time, 3 by default                                 |
| `--angle <driver>` | Graphics driver used by Chromium, `vulkan` by default. Try `d3d11` or `metal`. |

This needs a real GPU with WebGL 2. Pixels differ slightly between graphics cards, so only commit
the images you meant to change.

## How it works

- `engine/tracer.js` and `engine/glsl.js` are a small path tracer over signed distance fields. It
  gives soft shadows, reflections, glass, haze and depth of field. Work is split over many short
  frames so the graphics driver stays responsive.
- `engine/board.js` draws on top with a 2D canvas: type, arrows, badges, color grade and grain.
- `engine/shapes.js` holds shapes shared by several scenes, such as the camera lens and the cars.
- `scenes/<folder>.js` has one entry per image. The key is also the output path, so
  `gaming/voxel-castle` becomes `src/samples/art/gaming/voxel-castle.webp`.

Each image is saved as WebP at the highest quality that fits its size budget.

## Changing or adding an image

1. Edit or add an entry in `scenes/`. A scene with a `glsl` field is traced in 3D. One without it is
   a flat graphic drawn by `post(board)` alone. Board coordinates are always 768 units wide.
2. Preview it with `--draft --sheet` and check that it still reads on the 168px sheet.
3. Render it without `--draft`.
4. For a new video, add its title, channel and numbers to `src/samples/data/<folder>.ts`. New
   channels need an entry in `channels.ts` and an avatar in `scenes/avatars.js`.

`src/samples/data/data.test.ts` fails when an image and its entry do not match up.

The type comes from the open fonts listed in `package.json`. The exceptions are
`technology/terminal-habits` and `uploads/typewriter`, which use the system's monospace font.
