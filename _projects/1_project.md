---
layout: page
title: Structure From Motion
description: 3D reconstruction based on sequence of images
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

This project reconstructs a 3D point cloud of a Buddha statue, and the pose of the camera for every photo, from a sequence of 24 images. The pipeline finds matching points between images, computes the camera motion, triangulates 3D points, and finally refines everything together with bundle adjustment in GTSAM.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/img/SFM/SFM_pipeline.webm" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true %}
  </div>
</div>

## First approach: optical flow and factorization

My [previous implementation](https://github.com/yashmewada9618/Structure-From-Motion-by-factorization) detected SIFT features, tracked them with sparse optical flow, and recovered the structure with a factorization method based on Cholesky decomposition.

Optical flow assumes that a point keeps its brightness while it moves. A pixel with intensity $$I(x, y, t)$$ that moves by $$(\Delta x, \Delta y)$$ in time $$\Delta t$$ satisfies:

$$
I(x, y, t) = I(x + \Delta x, y + \Delta y, t + \Delta t)
$$

The first-order Taylor expansion of the right side is:

$$
I(x + \Delta x, y + \Delta y, t + \Delta t) \approx I(x, y, t) + I_x \Delta x + I_y \Delta y + I_t \Delta t
$$

Subtracting $$I(x, y, t)$$ and dividing by $$\Delta t$$ gives the optical flow equation, with $$u = \frac{dx}{dt}$$ and $$v = \frac{dy}{dt}$$:

$$
I_x u + I_y v = -I_t
$$

This is one equation with two unknowns, so the Lucas-Kanade method solves it by least squares over a small window around each feature.

This approach has two limitations:

1. **Accumulation of errors.** Optical flow estimates motion locally, so small errors add up over time and the reconstructed structure drifts.
2. **No global consistency.** Nothing ensures that the structure stays accurate and coherent across all frames.

Bundle adjustment solves these errors with a global optimization.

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

## Bundle adjustment

Bundle adjustment refines all camera poses and all 3D points together, so that the projected points are as close as possible to the observed ones. It minimizes the reprojection error:

$$
\epsilon = \sum_{i=1}^{N} \sum_{j=1}^{M} \left\Vert \mathbf{u}_{ij} - \pi \left( \mathbf{P}_i \mathbf{X}_j \right) \right\Vert^2
$$

Here $$\mathbf{u}_{ij}$$ is the observed position of point $$j$$ in image $$i$$, $$\mathbf{P}_i$$ is the camera matrix of image $$i$$ and $$\mathbf{X}_j$$ is the 3D point. Only the points that are visible in an image count. The function $$\pi$$ projects to pixels by dividing by the third row:

$$
\pi \left( \mathbf{P}_i \mathbf{X}_j \right) = \frac{1}{\mathbf{P}_i^{(3)} \mathbf{X}_j} \begin{bmatrix} \mathbf{P}_i^{(1)} \mathbf{X}_j \\ \mathbf{P}_i^{(2)} \mathbf{X}_j \end{bmatrix}
$$

{% include animation.liquid scene="bundle" label="Camera poses and 3D points of a house move from a rough guess to the right place" legend="blue:Estimated points|orange:Distance to the true position|ink:Cameras" %}

<div class="caption">
  A simulated example, not data from this project: eight cameras look at a small house. The first guess is wrong on purpose, and each Levenberg-Marquardt iteration moves the cameras and points until the projections match.
</div>

### Jacobians

The error of one observation is $$\mathbf{e}_{ij} = \mathbf{u}_{ij} - \pi(\mathbf{P}_i \mathbf{X}_j)$$. It is not linear, so each iteration linearizes it. With $$(x, y, z)$$ the point in the camera frame and $$f$$ the focal length, the derivative of the projection is:

$$
\frac{\partial \pi}{\partial (x, y, z)} = \begin{bmatrix} \frac{f}{z} & 0 & -\frac{f x}{z^2} \\ 0 & \frac{f}{z} & -\frac{f y}{z^2} \end{bmatrix}
$$

The chain rule then gives two blocks, one for the pose and one for the landmark:

$$
\mathbf{A}_{ij} = \frac{\partial \mathbf{e}_{ij}}{\partial \mathbf{P}_i} \in \mathbb{R}^{2 \times 6}, \qquad \mathbf{B}_{ij} = \frac{\partial \mathbf{e}_{ij}}{\partial \mathbf{X}_j} \in \mathbb{R}^{2 \times 3}
$$

Stacking them for all observations gives the full Jacobian $$\mathbf{J}$$, with one block of columns per pose and per point.

### Levenberg-Marquardt

Each iteration solves for an update $$\Delta$$ of all poses and points. The Hessian is approximated by $$\mathbf{H} = \mathbf{J}^T \mathbf{J}$$:

$$
\left( \mathbf{J}^T \mathbf{J} + \lambda \mathbf{I} \right) \Delta = -\mathbf{J}^T \mathbf{e}
$$

A small $$\lambda$$ gives a fast Gauss-Newton step, and a large $$\lambda$$ gives a careful gradient descent step. The optimizer lowers $$\lambda$$ after a step that reduces the error, and raises it otherwise. I used the implementation in GTSAM.

### Schur complement

There are far more points than cameras, so this system is large. It has a useful structure, though. No two points share an observation, so the block $$\mathbf{C}$$ for the points is block diagonal and cheap to invert:

$$
\begin{bmatrix} \mathbf{B} & \mathbf{E} \\ \mathbf{E}^T & \mathbf{C} \end{bmatrix} \begin{bmatrix} \Delta_c \\ \Delta_p \end{bmatrix} = \begin{bmatrix} \mathbf{v} \\ \mathbf{w} \end{bmatrix}
$$

Eliminating the points leaves a small system for the cameras only. The points follow by back substitution, and no information is lost:

$$
\left( \mathbf{B} - \mathbf{E} \mathbf{C}^{-1} \mathbf{E}^T \right) \Delta_c = \mathbf{v} - \mathbf{E} \mathbf{C}^{-1} \mathbf{w}, \qquad \Delta_p = \mathbf{C}^{-1} \left( \mathbf{w} - \mathbf{E}^T \Delta_c \right)
$$

Read more about bundle adjustment [here](https://www.cs.cmu.edu/~kaess/vslam_cvpr14/media/VSLAM-Tutorial-CVPR14-A13-BundleAdjustment.pdf).

## Output

The complete working code is in [SFM_main.py](https://github.com/kumar-abhina/Structure-From-Motion_using_Bundle_Adjustment/blob/main/SFM_main.py) in the GitHub repository. Below is the output I got using bundle adjustment. The 3D structure somewhat resembles that of Buddha. The optimizer tried to minimize the reprojection error up to 420 pixels which is still more as the 3D points are scaled.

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

<div class="row justify-content-center">
  <div class="col-sm-8 mt-3 mt-md-0">
    {% include figure.liquid path="assets/img/camera_poses.png" title="Camera poses with bundle adjustment (green) and without (red)" alt="Camera poses with bundle adjustment (green) and without (red)" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Camera poses with bundle adjustment (green) and without it (red).
</div>

## How the 3D points are obtained

So the steps followed for creating the 3D points are as follows:

1. For first pair of images the 3D point cloud is initialised.
   - The keypoints are obtained using SIFT with `nfeatures=5000` and `nOctaveLayers=3`.
   - The matches are obtained using `cv2.FlannBasedMatcher()`.
   - The matches are filtered using `cv2.RANSAC` and `cv2.findEssentialMat()`.
   - The camera pose is obtained using `cv2.recoverPose()`.
   - The 3D points are obtained using `cv2.triangulatePoints()`.
   - A dictionary and a class object for 3d points had been maintained throughout the code, where for every 3D point its corresponding 2D points in which it is visible is stored.
2. For the next pair of images, the 3D points are obtained as follows:

   - The keypoints are obtained using SIFT with `nfeatures=5000` and `nOctaveLayers=3`.
   - The matches are obtained using `cv2.FlannBasedMatcher()`.
   - The matches are filtered using `cv2.RANSAC`.
   - Then an exhaustive search is performed to find if the filtered keypoints were previously in the dictionary or not, if not then it is added to the dictionary. If it was in the dictionary then its corresponding 3D point and its index is obtained.
   - The new keypoints are again filtered based on the found matched points from the dictionary.
   - Those points are used to obtain the relative Camera poses and this time `cv2.solvePnPRansac()`
   - For the obtained rotation and translation, the 3D points are triangulated using `cv2.triangulatePoints()`.
   - The new 3D points are added to the dictionary and the corresponding 2D points are added to the class object, after checking if the 3D point is already in the dictionary or not.

3. The above steps are repeated for all the pairs of images. And finally Bundle Adjustment is performed using `gtsam` library.

The graph optimization was able to reduce the pixel reprojection error from 1400 to 600 pixels, which is still more. The reason for this is that the 3D points are scaled. The 3D points are scaled because the camera poses are obtained using `cv2.solvePnPRansac()` which gives the camera pose up to a scale factor. So the 3D points are scaled. The graph optimization tries to minimize the reprojection error by adjusting the camera poses and the 3D points. But as the 3D points are scaled, the optimizer is not able to reduce the reprojection error below 600 pixels.
