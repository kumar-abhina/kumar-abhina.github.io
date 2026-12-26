---
layout: page
title: Structure From Motion
description: A colored 3D point cloud of a statue and all camera poses, from 24 photos
img: /assets/img/SFM/SFM_thumb.gif
tags: formatting math
importance: 1
category: work
clip: SFM
featured: 4
animations: true
---

<a href="https://github.com/kumar-abhina/Structure-From-Motion_using_Bundle_Adjustment">GitHub</a>

## Overview

This project rebuilds a statue in 3D from 24 ordinary photos. It finds the position of the camera for every photo and a colored point cloud of the statue, then refines both together with bundle adjustment in [GTSAM](https://gtsam.org/).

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

## Limitations

- **The camera matrix is a guess.** The focal length is set to 1,500 px and is not calibrated, so the shape can be distorted.
- **The scale is arbitrary.** The axes in the plots are not in meters.
- **Wrong matches stay in.** The projection factors have no robust loss, so a few outliers pull on the result.
- **Only neighboring photos are matched.** Nothing connects the last photos back to the first ones.
