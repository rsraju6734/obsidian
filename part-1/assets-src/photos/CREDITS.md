# Demo photo credits

All four source photos are from Unsplash under the [Unsplash License](https://unsplash.com/license): free to use for commercial and non-commercial purposes, no permission or attribution required. Attribution is still given here as good practice. They are demo assets only; replace them with the client's own product photography before launch.

| File | Garment | Source |
|---|---|---|
| `tee.jpg` | White crew-neck tee on grey | https://unsplash.com/photos/a-white-shirt-on-a-white-background-4rUYuwJ2vGw |
| `crew.jpg` | White crewneck sweatshirt flat-lay | https://unsplash.com/photos/white-crew-neck-long-sleeve-shirt-7cERndkOyDw |
| `bomber.jpg` | Navy sherpa-collar bomber | https://unsplash.com/photos/blue-zip-up-hoodie-jacket-TcRaVI3LXds |
| `denim.jpg` | Light-wash denim trucker | https://unsplash.com/photos/a-pair-of-jeans-and-a-jean-jacket-on-a-white-background-LdekusMFSsA |

## Pipeline

1. `python -P -E scripts/cutout.py assets-src/photos assets-src/cutouts` uses OpenCV GrabCut to cut each garment out to a transparent PNG.
2. `npm run assets:photos` recolours every colourway from the photo's own fabric shading, adds the printed varsity jerseys and detail crops, and writes `public/demo/photos/*.webp`.
