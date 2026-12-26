---
layout: page
title: Underwater Image Mosaic
description: 28 seafloor photos of a Roman shipwreck joined into one picture with a pose graph
img: assets/img/thumbs/mosaic.jpg
tags: formatting math
importance: 3
category: work
clip: mosaic
---

## Overview

This project stitches overlapping photos of the seafloor into one large picture. The photos show the remains of a Roman shipwreck at Skerki Bank in the Mediterranean. A single photo covers only a few amphoras, because light does not travel far under water.

The project is based on this paper:

> O. Pizarro and H. Singh, "Toward large-area mosaicing for underwater scientific applications", _IEEE Journal of Oceanic Engineering_, vol. 28, no. 4, pp. 651-672, 2003. [doi:10.1109/JOE.2003.819154](https://doi.org/10.1109/JOE.2003.819154)

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/mosaic.jpg" title="Mosaic of 28 photos" alt="Gray mosaic of the seafloor with a pile of about twenty amphoras" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  28 photos in one mosaic.
</div>

## How it works

1. **Prepare the photos.** CLAHE raises the local contrast, because the light of the vehicle is uneven and the water removes contrast.
2. **Find and match points.** SIFT finds keypoints, and only the strongest one within 3 pixels is kept. Each photo is compared with every other photo, and the ratio test drops unclear matches.
3. **Remove wrong matches.** RANSAC finds the motion that most matches agree on.
4. **Build the pose graph.** Every photo gets a pose, and every pair with enough matches adds a link.
5. **Optimize.** GTSAM finds the poses that fit all links best.
6. **Blend.** All photos are drawn onto one canvas.

## Motion between two photos

The camera looks straight down from a nearly constant height. The motion between two photos is then a shift $$\mathbf{t}$$, a turn $$\theta$$ and a scale $$s$$. A point $$\mathbf{p}'$$ in the second photo appears in the first one at:

$$
\mathbf{p} = s \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix} \mathbf{p}' + \mathbf{t}
$$

These are four unknowns, and each match gives two equations, so two matches are enough for a guess. RANSAC tries many random pairs of matches and keeps the motion that brings the most matches within 4 pixels. Motions with a turn above 20 degrees or a scale change above 15% can't be right for this survey, so they are rejected.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/matches.jpg" title="Matches before and after RANSAC" alt="Two photos joined by 69 crossing lines before RANSAC and by 33 nearly parallel lines after it" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Matches between photos 14 and 16. RANSAC keeps 33 of 69.
</div>

## Pose graph

Placing the photos one after another lets small errors add up. The pose graph uses all links at once, including the ones between the survey lines.

Each photo $$i$$ gets a pose $$\mathbf{x}_i = (x_i, y_i, \theta_i)$$, measured at its center. Each link $$\mathbf{z}_{ij}$$ is the measured motion between two photos. The error of a link is the difference between the motion that the poses predict and the measured one:

$$
\mathbf{e}_{ij} = \left( \mathbf{x}_i^{-1} \mathbf{x}_j \right) \ominus \mathbf{z}_{ij}
$$

The Levenberg-Marquardt method in GTSAM finds the poses with the smallest total error:

$$
\min_{\mathbf{x}} \; \sum_{(i,j)} \rho\left( \left\lVert \mathbf{e}_{ij} \right\rVert_{\Sigma_{ij}} \right), \qquad
\Sigma_{ij} = \frac{1}{n_{ij}} \, \text{diag}\left( 20^2, \; 20^2, \; 0.1^2 \right)
$$

Here $$n_{ij}$$ is the number of matches behind the link, so links with more matches count more. The Huber loss $$\rho$$ limits the effect of wrong links. With $$k = 1.345$$ it is quadratic for small errors and linear for large ones:

$$
\rho(r) = \begin{cases} \frac{1}{2} r^2 & r \le k \\ k \left( r - \frac{1}{2} k \right) & r > k \end{cases}
$$

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/pose_graph.png" title="Pose graph" alt="Pose graph with 28 numbered photos in four columns, joined by links" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/img/thumbs/mosaic.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  Left: the 28 photos and the 101 links between them. Right: the finished mosaic uncovered in the order of the survey. The photo outlines are approximate.
</div>

## Blending

The slow change of brightness in each photo is removed first. Each pixel of the mosaic $$M$$ is then a weighted mean of all photos $$I_i$$ that show it:

$$
M(\mathbf{u}) = \frac{\sum_i w_i(\mathbf{u}) \, I_i(\mathbf{u})}{\sum_i w_i(\mathbf{u})}
$$

The weight $$w_i$$ falls from the center of a photo to its edges, which hides the seams.

## Results

The error is the distance in the mosaic between two matched points that should lie on top of each other. It is measured over all 101 links:

|                                 | Median | RMS    | 95% of the matches are below |
| ------------------------------- | ------ | ------ | ---------------------------- |
| Photos placed one after another | 3.0 px | 8.0 px | 16.4 px                      |
| After pose graph optimization   | 3.2 px | 5.2 px | 11.0 px                      |

The largest errors shrink by about a third, while the median hardly changes.

## Limitations

- **The seafloor is treated as flat.** Tall objects look different from each position, so some amphoras are slightly blurred.
- **Each photo only moves and turns.** Differences in height and tilt between photos are not corrected.
- **The settings fit this survey.** Photos with large turns or changes of height need other limits.

## Photo credit

The photos belong to the Skerki Bank survey of 1997 and were course material for EECE 7150 Autonomous Field Robotics at Northeastern University. The survey is described in:

> R. D. Ballard, A. M. McCann et al., "The discovery of ancient history in the deep sea using advanced deep submergence technology", _Deep-Sea Research Part I_, vol. 47, no. 9, pp. 1591-1620, 2000.
