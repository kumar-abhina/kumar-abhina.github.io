---
layout: page
title: Structure From Motion
description: A statue in 3D from 24 photos, first as 1,166 points and then as a dense cloud of 1.7 million
img: /assets/img/thumbs/sfm_dense.jpg
tags: formatting math
importance: 1
category: work
clip: sfm_dense
featured: 4
animations: true
pointcloud: true
---

<a href="https://github.com/kumar-abhina/Structure-From-Motion_using_Bundle_Adjustment">GitHub</a>

## Overview

This project rebuilds a statue in 3D from 24 ordinary photos. It finds the position of the camera for every photo and a colored point cloud of the statue, then refines both together with bundle adjustment in [GTSAM](https://gtsam.org/). A second version matches more photos with each other and adds a depth sweep, which turns about a thousand points into 1.7 million.

{% include pointcloud.liquid path="/assets/Projects/sfm_dense" label="A 3D point cloud of a carved wooden Buddha head in front of a wall." %}

<div class="caption">
  Drag to turn the statue, and use the buttons to compare the three versions. Phones load a lighter cloud.
</div>

The next sections explain the original pipeline. The [dense version](#dense-reconstruction) and a [comparison with COLMAP](#compared-with-colmap) follow after its results.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/img/SFM/SFM_pipeline.webm" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true %}
  </div>
</div>

<div class="caption">
  The script working through the photos.
</div>

## How it works

1. **Features.** SIFT finds up to 1,000 keypoints in each photo. Non-maximum suppression keeps only the strongest one in each small area.
2. **Matching.** Each photo is matched with the next one. A match counts only if it is clearly better than the second best, with a distance ratio below 0.75.
3. **First two photos.** The essential matrix gives the relative pose of the first two cameras. Their matches become the first 3D points.
4. **Next photos.** Points that are already in the cloud and visible in the new photo give its pose. New matches are triangulated and added to the cloud.
5. **Bundle adjustment.** All camera poses and all points are refined together.

## Two-view geometry

Two matching points $$x_1$$ and $$x_2$$, in normalized image coordinates, satisfy the epipolar constraint. The essential matrix $$E$$ holds the rotation $$R$$ and translation $$t$$ between the two cameras:

$$
x_2^T E \, x_1 = 0, \qquad E = [t]_\times R
$$

RANSAC estimates $$E$$ and removes wrong matches. Decomposing $$E$$ gives $$R$$ and $$t$$, but $$t$$ only up to scale.

With the projection matrices $$P_1$$ and $$P_2$$ known, each 3D point $$X$$ follows from its two pixels. Each view gives two linear equations, where $$P^{(k)}$$ is row $$k$$ of $$P$$:

$$
\left( u \, P^{(3)} - P^{(1)} \right) X = 0, \qquad \left( v \, P^{(3)} - P^{(2)} \right) X = 0
$$

Stacking both views gives $$A X = 0$$, which is solved with the singular value decomposition of $$A$$.

## Adding the next photo

From the third photo on, some matched keypoints already have a 3D point. That turns the problem around: the points $$\mathbf{X}_j$$ are known and the pose $$(\mathbf{R}_i, \mathbf{t}_i)$$ is not. With the camera matrix $$\mathbf{K}$$, a point appears in photo $$i$$ at:

$$
\hat{\mathbf{u}}_{ij} = \pi\left( \mathbf{K} \left( \mathbf{R}_i \mathbf{X}_j + \mathbf{t}_i \right) \right), \qquad \pi(x, y, z) = \left( \frac{x}{z}, \frac{y}{z} \right)
$$

Finding the pose from such pairs is the perspective-n-point problem (PnP). RANSAC solves it on small random sets of points and keeps the pose that most points agree with. This also carries the scale of the first pair over to every new camera.

## Bundle adjustment

Each pose depends on the ones before it, so errors add up from photo to photo. Bundle adjustment corrects them by moving all cameras and all points at once, until the projections fit the detected keypoints $$\mathbf{u}_{ij}$$ as well as possible:

$$
\min_{\{\mathbf{R}_i, \mathbf{t}_i\}, \{\mathbf{X}_j\}} \; \sum_{(i,j)} \frac{1}{\sigma^2} \left\Vert \mathbf{u}_{ij} - \hat{\mathbf{u}}_{ij} \right\Vert^2
$$

The sum runs over every point $$j$$ that was detected in photo $$i$$. In the code this is a factor graph: every camera pose and every point is a variable, and every observation is a projection factor with $$\sigma = 10$$ px. A prior on the first camera and one on the first point fix the position and the scale, which photos alone can't give.

{% include animation.liquid scene="bundle" label="Camera poses and 3D points of a house move from a rough guess to the right place" legend="blue:Estimated points|orange:Distance to the true position|ink:Cameras" %}

<div class="caption">
  A simulated example, not data from this project: eight cameras look at a small house. The first guess is wrong on purpose, and each Levenberg-Marquardt iteration moves the cameras and points until the projections match.
</div>

### Jacobians

The error of one observation is $$\mathbf{e}_{ij} = \mathbf{u}_{ij} - \hat{\mathbf{u}}_{ij}$$. It is not linear, so each iteration linearizes it. With $$(x, y, z)$$ the point in the camera frame and $$f$$ the focal length, the derivative of the projection is:

$$
\frac{\partial \pi}{\partial (x, y, z)} = \begin{bmatrix} \frac{f}{z} & 0 & -\frac{f x}{z^2} \\ 0 & \frac{f}{z} & -\frac{f y}{z^2} \end{bmatrix}
$$

The chain rule then gives two blocks, one for the pose $$\mathbf{T}_i$$ and one for the point:

$$
\mathbf{A}_{ij} = \frac{\partial \mathbf{e}_{ij}}{\partial \mathbf{T}_i} \in \mathbb{R}^{2 \times 6}, \qquad \mathbf{B}_{ij} = \frac{\partial \mathbf{e}_{ij}}{\partial \mathbf{X}_j} \in \mathbb{R}^{2 \times 3}
$$

Stacking them for all observations gives the full Jacobian $$\mathbf{J}$$, with one block of columns per pose and per point.

### Levenberg-Marquardt

Each iteration solves for an update $$\Delta$$ of all poses and points. The Hessian is approximated by $$\mathbf{H} = \mathbf{J}^T \mathbf{J}$$:

$$
\left( \mathbf{J}^T \mathbf{J} + \lambda \mathbf{I} \right) \Delta = -\mathbf{J}^T \mathbf{e}
$$

A small $$\lambda$$ gives a fast Gauss-Newton step, and a large $$\lambda$$ gives a careful gradient descent step. The optimizer lowers $$\lambda$$ after a step that reduces the error, and raises it otherwise. The code uses the implementation in GTSAM.

### Schur complement

There are far more points than cameras, so this system is large. It has a useful structure, though. No two points share an observation, so the block $$\mathbf{C}$$ for the points is block diagonal and cheap to invert:

$$
\begin{bmatrix} \mathbf{B} & \mathbf{E} \\ \mathbf{E}^T & \mathbf{C} \end{bmatrix} \begin{bmatrix} \Delta_c \\ \Delta_p \end{bmatrix} = \begin{bmatrix} \mathbf{v} \\ \mathbf{w} \end{bmatrix}
$$

Eliminating the points leaves a small system for the cameras only. The points follow by back substitution, and no information is lost:

$$
\left( \mathbf{B} - \mathbf{E} \mathbf{C}^{-1} \mathbf{E}^T \right) \Delta_c = \mathbf{v} - \mathbf{E} \mathbf{C}^{-1} \mathbf{w}, \qquad \Delta_p = \mathbf{C}^{-1} \left( \mathbf{w} - \mathbf{E}^T \Delta_c \right)
$$

## Results

The reprojection error is the distance in the photo between a detected keypoint and the place where its 3D point lands. It was measured by running [SFM_main.py](https://github.com/kumar-abhina/Structure-From-Motion_using_Bundle_Adjustment/blob/main/SFM_main.py) on the 24 photos, which gives 1,130 points and 2,843 observations:

|              | Before bundle adjustment | After   |
| ------------ | ------------------------ | ------- |
| Median error | 0.79 px                  | 0.71 px |
| Mean error   | 2.61 px                  | 1.37 px |
| RMS error    | 15.0 px                  | 9.0 px  |

Most points fit to less than a pixel. A few wrong matches fit very badly, by up to 467 px after the adjustment, and they dominate the RMS error.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/SFM/output.png" title="Point cloud and camera poses before bundle adjustment" alt="Point cloud and camera poses before bundle adjustment" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/SFM/after_BA_pointcloud_and_camera.png" title="Point cloud and camera poses after bundle adjustment" alt="Point cloud and camera poses after bundle adjustment" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Point cloud and camera poses before (left) and after (right) bundle adjustment.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/SFM/camera_pose_BeforeBA.png" title="Camera poses before bundle adjustment" alt="Camera poses before bundle adjustment" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/SFM/camera_pose_after_BA.png" title="Camera poses after bundle adjustment" alt="Camera poses after bundle adjustment" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Camera poses before (left) and after (right) bundle adjustment.
</div>

## Dense reconstruction

The original pipeline only rebuilds places where SIFT finds a keypoint. A dense reconstruction looks for the depth of every pixel instead. This needs accurate cameras, so the second version improves them first. Its code is new, builds on the original pipeline, and is in the [dense folder](https://github.com/kumar-abhina/Structure-From-Motion_using_Bundle_Adjustment/tree/main/dense) of the repository.

### Better cameras

A small error in a camera moves its rays away from the right point. With the original cameras, only 3.7% of the scored pixels passed the check described below. Four changes raised this to 66.3%:

- **All pairs of photos are matched,** not only neighbors. Each point is then seen in 4.6 photos on average instead of 2.5, which ties the cameras together.
- **A better first pair.** Photos 1 and 2 were taken from almost the same place. The angle between their rays is only 0.07°, so they say almost nothing about depth. The new version starts with photos 17 and 21, which are 11.9° apart.
- **The focal length is estimated** together with the cameras. It moves from the guess of 1,500 px to 1,691 px.
- **Bad matches lose their pull.** Bundle adjustment uses a robust Huber loss, and observations with an error above 2.5 px are removed.

### The depth sweep

The sweep takes one photo as the reference and moves a plane through the scene, from near to far. For a plane with normal $$\mathbf{n}$$ at distance $$d$$, the points on it satisfy $$\mathbf{n}^\top \mathbf{X} = d$$ in the reference camera. A pixel $$\mathbf{u}$$ of the reference photo then lands in another photo at a place given by a homography:

$$
\mathbf{u}' \sim \mathbf{K} \left( \mathbf{R} + \frac{\mathbf{t} \, \mathbf{n}^\top}{d} \right) \mathbf{K}^{-1} \, \mathbf{u}
$$

Here $$\mathbf{R}$$ and $$\mathbf{t}$$ are the motion from the reference camera to the other one. Where the plane touches the statue, the warped photo looks like the reference photo. This is measured in a small window with the normalized cross-correlation of the gray values $$g$$ and $$g'$$, which does not change with brightness or contrast:

$$
\text{ZNCC} = \frac{\overline{g g'} - \bar{g} \, \bar{g}'}{\sigma_g \, \sigma_{g'}}
$$

Each photo is swept with 160 depths in 5 directions and compared with up to 6 other photos. The score of a depth is the mean of its three best photos, so a photo in which the spot is hidden does no harm. The best depth wins for each pixel, and pixels with a low score are dropped.

In the last step, every point is projected into the other photos. It is kept only if the depths of at least three of them put it in the same place, to within 1.5 px and 1% of the depth.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/sfm_dense/original.jpg" title="Original pipeline with 1,166 points" alt="Original pipeline with 1,166 points" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/sfm_dense/more.jpg" title="All pairs matched with 2,125 points" alt="All pairs matched with 2,125 points" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/sfm_dense/dense.jpg" title="Dense sweep with 1.7 million points" alt="Dense sweep with 1.7 million points" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the original pipeline, 1,166 points in this run. Middle: all pairs matched, 2,125 points. Right: the dense sweep, 1,696,611 points, of which 700,000 are drawn.
</div>

The smooth cheeks and the plain shelf still have holes, because every spot looks like the next one there. Some edges have a thin pale fringe. The back of the statue is missing, because no photo shows it.

## Compared with COLMAP

[COLMAP](https://colmap.github.io/) is a widely used program for structure from motion. The building blocks are the same: SIFT, RANSAC, the essential matrix, PnP, triangulation and bundle adjustment. COLMAP collects more evidence and corrects itself more often:

| Step              | Original pipeline            | COLMAP                                                          |
| ----------------- | ---------------------------- | --------------------------------------------------------------- |
| Features          | SIFT, up to 1,000 per photo  | SIFT, up to 8,192 per photo                                     |
| Matching          | Each photo with the next one | All pairs, and a match must hold in both directions             |
| First pair        | Always photos 1 and 2        | Searches for a pair with many matches and a wide angle          |
| Next photo        | In file order                | The photo that can be placed best                               |
| Triangulation     | From two photos              | From many photos, with checks on angle and error                |
| Focal length      | Fixed at a guess of 1,500 px | Estimated, 1,698 px here                                        |
| Bundle adjustment | Once, at the end             | Again and again while the model grows                           |
| Bad matches       | Kept                         | Removed after each adjustment                                   |
| Dense cloud       | None                         | PatchMatch stereo, with a depth and surface direction per pixel |

COLMAP was run on the same 24 photos to check the cameras:

|                                       | Original pipeline | All pairs matched | COLMAP    |
| ------------------------------------- | ----------------- | ----------------- | --------- |
| Largest difference in camera rotation | 23°               | about 0.1°        | reference |
| Focal length                          | 1,500 px          | 1,691 px          | 1,698 px  |
| Sparse points                         | 1,166             | 2,125             | 2,517     |
| Photos per point                      | 2.5               | 4.6               | 5.0       |
| RMS reprojection error                | 2.97 px           | 0.92 px           |           |

The original pipeline gives slightly different numbers with every setup, so its RMS error here differs from the one in the results above. The 0.92 px is measured after the matches above 2.5 px were removed.

COLMAP is a reference here, not the truth. Only its sparse step was run, because the installed version cannot use the graphics card. The dense clouds of the two programs are therefore not compared, and every cloud on this page comes from this project's own code.

## Limitations

- **The camera is not calibrated.** The original pipeline uses a guessed focal length of 1,500 px. The second version estimates it from the photos.
- **The scale is arbitrary.** The axes in the plots are not in meters.
- **Wrong matches stay in the original pipeline.** The projection factors have no robust loss, so a few outliers pull on the result.
- **The original pipeline matches only neighboring photos.** Nothing connects the last photos back to the first ones.
