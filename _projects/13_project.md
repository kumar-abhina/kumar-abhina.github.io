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
    {% include video.liquid path="assets/Projects/underwater_mosaic/build.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  The mosaic forms from the 28 photos: placed one after another, linked, and moved into place by the factor graph.
</div>

## Step 1: The photos

The vehicle flew over the wreck in four lines and took 28 photos that overlap. They are numbered in the order of the survey.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/photos.jpg" title="The 28 photos" alt="The 28 gray photos of the seafloor in four rows, with numbers" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The 28 photos.
</div>

## Step 2: Find features

The light of the vehicle is uneven, and the water removes contrast. CLAHE raises the local contrast first. SIFT then finds keypoints, and only the strongest one within 3 pixels is kept.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/features.jpg" title="Features in one photo" alt="Photo 15 as taken, with more contrast, and with 2129 keypoints" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Photo 15 as taken, after CLAHE, and with its keypoints.
</div>

## Step 3: Match the features

Each photo is compared with every other photo. For each keypoint, the ratio test compares the best match with the second best one. It keeps the match only if its distance is clearly smaller, below 0.8 times the second distance. Some of the remaining matches are still wrong.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/underwater_mosaic/matching.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  From keypoints to a pair of aligned photos, with the real matches between photos 14 and 16.
</div>

## Step 4: Remove wrong matches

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

## Step 5: Place the photos one after another

Each photo is placed with its link to the photo before it. The small errors of these links add up along the way. Where two survey lines meet, the photos no longer fit, and some amphoras appear twice.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/mosaic_before.jpg" title="Mosaic before refinement" alt="Mosaic of the seafloor in which some amphoras have a double outline" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  All 28 photos, placed one after another.
</div>

## Step 6: Refine with a factor graph

The factor graph uses all 101 links at once, including the ones between the survey lines. Every photo is a variable, and every link is a factor that pulls two photos toward the motion measured between them.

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

Nearly all of the change happens in the first two iterations.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/pose_graph.png" title="Factor graph before and after optimization" alt="Two graphs of the 28 photos; most links between the survey lines have a large error before optimization and a small one after it" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The 28 photos and their 101 links. The color shows how badly each link fits.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/detail_before.jpg" title="Detail before refinement" alt="Amphoras with a double outline" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/detail_after.jpg" title="Detail after refinement" alt="The same amphoras with a single outline" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  A detail before (left) and after (right) the refinement. The large amphora at the top has a double edge at first.
</div>

## Step 7: Blend

The slow change of brightness in each photo is removed first. Each pixel of the mosaic $$M$$ is then a weighted mean of all photos $$I_i$$ that show it:

$$
M(\mathbf{u}) = \frac{\sum_i w_i(\mathbf{u}) \, I_i(\mathbf{u})}{\sum_i w_i(\mathbf{u})}
$$

The weight $$w_i$$ falls from the center of a photo to its edges, which hides the seams.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/underwater_mosaic/mosaic.jpg" title="Finished mosaic" alt="Gray mosaic of the seafloor with a pile of about twenty amphoras" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The finished mosaic of 28 photos.
</div>

## Results

The error is the distance in the mosaic between two matched points that should lie on top of each other. It is measured over all 101 links:

|                                 | Median | RMS     | 95% of the matches are below |
| ------------------------------- | ------ | ------- | ---------------------------- |
| Photos placed one after another | 3.0 px | 19.9 px | 48.2 px                      |
| After pose graph optimization   | 3.2 px | 5.3 px  | 11.0 px                      |

The large errors shrink to about a quarter. The median hardly changes, because most matches belong to neighboring photos, which fit well from the start.

## Limitations

- **The seafloor is treated as flat.** Tall objects look different from each position, so some amphoras are slightly blurred.
- **Each photo only moves and turns.** Differences in height and tilt between photos are not corrected.
- **A few links still fit badly.** The link between photos 8 and 20 keeps a median error of 30 pixels. The Huber loss limits its effect.
- **The settings fit this survey.** Photos with large turns or changes of height need other limits.

## Photo credit

The photos belong to the Skerki Bank survey of 1997 and were course material for EECE 7150 Autonomous Field Robotics at Northeastern University. The survey is described in:

> R. D. Ballard, A. M. McCann et al., "The discovery of ancient history in the deep sea using advanced deep submergence technology", _Deep-Sea Research Part I_, vol. 47, no. 9, pp. 1591-1620, 2000.
