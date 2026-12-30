---
layout: page
title: Underwater Detection and 3D Shipwrecks
description: YOLO11, YOLO26 and RF-DETR compared on underwater photos, and two real wrecks rebuilt in 3D
img: assets/Projects/Underwater/ship_3d.jpg
tags: formatting math
importance: 2
category: work
---

Two questions, one project: which modern detector finds marine life best, and can a wreck be rebuilt in 3D from ordinary diver photos? Three detectors were trained on the same 8,820 photos, and a shipwreck and an aircraft wreck were reconstructed from 3,516 photos. The best detector then marked corals on the 3D aircraft.

## Explore the wrecks

Drag to turn, scroll or pinch to zoom. Each model is about 7 MB and loads when you click it.

<div class="row">
  <div class="col-md mt-3">
    <button type="button" class="wreck" data-viewer="{{ '/assets/Projects/Underwater/ship_viewer.html' | relative_url }}" data-name="Shipwreck in 3D">
      {% include figure.liquid loading="eager" path="assets/Projects/Underwater/ship_3d.jpg" alt="3D model of a shipwreck lying on the seabed" %}
      <span>Open the ship in 3D</span>
    </button>
  </div>
  <div class="col-md mt-3">
    <button type="button" class="wreck" data-viewer="{{ '/assets/Projects/Underwater/aircraft_viewer.html' | relative_url }}" data-name="Aircraft wreck in 3D">
      {% include figure.liquid loading="eager" path="assets/Projects/Underwater/aircraft_3d.jpg" alt="3D model of an aircraft wreck with corals circled" %}
      <span>Open the aircraft in 3D</span>
    </button>
  </div>
</div>
<div id="wreck-view" class="mt-3" hidden>
  <iframe title="" allow="fullscreen"></iframe>
  <a href="#" target="_blank" rel="noopener">Open in a full window</a>
</div>

<style>
  article table { margin-bottom: 1.5rem; } article .row, #wreck-view { margin-bottom: 1.25rem; }
  .wreck { position: relative; display: block; width: 100%; padding: 0; border: 0; border-radius: 6px; overflow: hidden; background: #121212; cursor: pointer; }
  .wreck figure { margin: 0; }
  .wreck img { display: block; width: 100%; }
  .wreck span { position: absolute; left: 0; right: 0; bottom: 0; padding: 8px; color: #fff; background: rgba(0, 0, 0, 0.65); }
  .wreck:hover span, .wreck:focus-visible span { background: var(--global-theme-color); }
  #wreck-view iframe { display: block; width: 100%; height: min(70vh, 560px); border: 0; border-radius: 6px; background: #121212; }
</style>
<script>
  document.querySelectorAll(".wreck").forEach(function (button) {
    button.addEventListener("click", function () {
      var box = document.getElementById("wreck-view");
      var frame = box.querySelector("iframe");
      frame.title = button.dataset.name;
      frame.src = button.dataset.viewer;
      box.querySelector("a").href = button.dataset.viewer;
      box.hidden = false;
      box.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
</script>

The camera positions come with the dataset and were computed with COLMAP. The dense part is this project's own code: a depth map for every photo by plane sweeping on the GPU, then only those points that at least three other photos confirm.

|                                             | Ship         | Aircraft    |
| ------------------------------------------- | ------------ | ----------- |
| Photos                                      | 2,287        | 1,229       |
| 3D points                                   | 18.4 million | 5.3 million |
| Typical depth difference from COLMAP points | 0.4%         | 0.6%        |

### Corals on the aircraft

RF-DETR's detections were placed in 3D and kept only where several photos agree. Seven places remain; six are clearly coral, and number 7 may be something else. Other corals in the photos were missed, so this is a map of some corals, not a count.

{% include figure.liquid path="assets/Projects/Underwater/corals.jpg" alt="Photos of the seven mapped corals" class="img-fluid rounded z-depth-1" zoomable=true %}

## Which detector is best?

All three were trained for 20 rounds and scored with the same tool on 4,200 test photos.

|                                 | YOLO11s    | YOLO26s | RF-DETR Small |
| ------------------------------- | ---------- | ------- | ------------- |
| Accuracy (mAP50-95)             | 59.4       | 61.1    | **64.0**      |
| Without near-duplicate photos   | 57.2       | 58.9    | **62.2**      |
| Corals, without near-duplicates | 43.9       | 46.1    | **51.0**      |
| Time per photo, RTX 4080 laptop | **19 ms**  | 21 ms   | 27 ms         |
| Training time                   | **33 min** | 40 min  | 179 min       |

- **RF-DETR** is the most accurate, **YOLO26** the best choice for speed.
- 16% of the official test photos look almost the same as a training photo. Without them every score drops by about 2 points, but the order stays the same.
- Both YOLO models were still improving in the last round, so longer training could narrow the gap.

{% include figure.liquid path="assets/Projects/Underwater/accuracy_per_round.png" alt="Accuracy of the three models after each training round" class="img-fluid rounded z-depth-1" zoomable=true %}

### On video

{% include figure.liquid path="assets/Projects/Underwater/video.jpg" alt="The three detectors side by side on two video frames" class="img-fluid rounded z-depth-1" zoomable=true caption="Top: fish. Bottom: an anchor chain that YOLO11 calls a cuttlefish and RF-DETR a turtle. The training photos have no class for man-made objects." %}

### Inside the networks

The first layer shows how different the designs are. YOLO26 slides small 3 x 3 filters over the photo and finds edges and colors. RF-DETR cuts the photo into 16 x 16 pixel patches, which its transformer layers then relate to each other.

<div class="row">
  <div class="col-md mt-3">
    {% include figure.liquid path="assets/Projects/Underwater/first_convolution_yolo26s.png" alt="First convolution of YOLO26" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-md mt-3">
    {% include figure.liquid path="assets/Projects/Underwater/first_convolution_rfdetr_small.png" alt="First convolution of RF-DETR" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>

## My own structure from motion against COLMAP

Can the cameras be found without COLMAP? My own pipeline uses SIFT, PnP and bundle adjustment in GTSAM. It is a tidied form of the second version from my [Structure from Motion]({{ '/projects/1_project/' | relative_url }}) project, which compares all pairs of photos. The first version only compares each photo with the next, and got stuck after 8 photos here. Both methods got the same 40 photos of the ship, followed by the same dense step.

{% include figure.liquid path="assets/Projects/Underwater/sfm_comparison.jpg" alt="Dense models from own cameras, COLMAP cameras and reference cameras" class="img-fluid rounded z-depth-1" zoomable=true %}

|                                                | Own pipeline | COLMAP      |
| ---------------------------------------------- | ------------ | ----------- |
| Photos placed                                  | 35 of 40     | 35 of 40    |
| Typical position error (% of viewing distance) | 0.33%        | 0.34%       |
| Typical direction error                        | 0.21°        | 0.24°       |
| Time                                           | 3.1 min      | **0.9 min** |

On this section both are equally accurate, and COLMAP is about three times faster. The reference cameras were also made with COLMAP, from all 2,287 photos, so this measures agreement, not the true position.

## Credits

- Wrecks: [Abyssal dataset](https://doi.org/10.5281/zenodo.21824088), CC BY 4.0, from photos by the Submerged Resources Center of the US National Park Service. The 3D models, coral crops and filter pictures are made from it.
- Video frames: [MEUVS](https://doi.org/10.5281/zenodo.20746075) by Sasithradevi A et al., CC BY 4.0, with boxes added.
- Training photos: [RUOD](https://github.com/dlut-dimt/RUOD). Models: [Ultralytics](https://github.com/ultralytics/ultralytics) YOLO11 and YOLO26, [RF-DETR](https://github.com/roboflow/rf-detr).
