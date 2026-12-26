---
layout: page
title: LiDAR and camera fusion with semantic segmentation
description: Every LiDAR point gets the class that a neural network sees at that place in the camera image
img: assets/Projects/Lidar_camera_fusion/fusion_frame.jpg
tags: formatting math
importance: 9
category: work
---

<a href="https://github.com/kumar-abhina/3D-Lidar_AND_RGB-Camera-Sensor-Fusion">GitHub</a>

A course project for EECE 5554 (Robotics Sensing and Navigation) at Northeastern University, together with my [project team](https://github.com/thakkar-nit/Lidar_SemSeg_Fusion).

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/Lidar_camera_fusion/fusion.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true %}
  </div>
</div>
<div class="caption">
  The result in RViz. Top left: LiDAR points projected onto the camera image. Top right: the segmented image. Bottom: the point cloud colored by class, with road in purple, vegetation in green and buildings in gray. Red points are the raw LiDAR scan.
</div>

## Idea

A LiDAR measures where things are, but not what they are. A camera image shows what things are, but not how far away. This project combines them: a neural network labels every pixel, and each LiDAR point then takes the label of the pixel it falls on. The result is a 3D point cloud in which the road, buildings and vegetation are separated.

The pipeline runs in ROS on driving data from KITTI:

1. A segmentation node takes each camera image and publishes a class image.
2. A fusion node projects the LiDAR points into the camera with the calibration between the two sensors.
3. Each point is colored by its class and published as a new point cloud.

## 1. Semantic segmentation

The network is **DeepLabV3+** with a MobileNet backbone, trained on the 19 classes of Cityscapes. Each image is resized to 420 × 420 pixels. The network returns a score $$z_c$$ for each class $$c$$ at every pixel $$(u, v)$$, and the class with the highest score wins:

$$
\hat{c}(u, v) = \arg\max_{c \in \{1, \dots, 19\}} \; z_c(u, v)
$$

DeepLabV3+ uses **atrous convolutions**, which leave gaps between the filter weights. With rate $$r$$, the output at position $$i$$ for a filter $$w$$ is:

$$
y[i] = \sum_k x[i + r \cdot k] \; w[k]
$$

A larger $$r$$ lets the filter see a larger area without more weights. The network runs several rates side by side, so it recognizes both a nearby road and a distant car.

## 2. Camera model and calibration

A point $$(X_c, Y_c, Z_c)$$ in the camera frame appears at the pixel:

$$
Z_c \begin{bmatrix} u \\ v \\ 1 \end{bmatrix} = K \begin{bmatrix} X_c \\ Y_c \\ Z_c \end{bmatrix}, \qquad
K = \begin{bmatrix} f_x & 0 & c_x \\ 0 & f_y & c_y \\ 0 & 0 & 1 \end{bmatrix}
$$

A real lens also bends straight lines. With $$x = X_c / Z_c$$, $$y = Y_c / Z_c$$ and $$\rho^2 = x^2 + y^2$$, the radial part of the distortion is:

$$
x_d = x \left( 1 + k_1 \rho^2 + k_2 \rho^4 + k_3 \rho^6 \right), \qquad y_d = y \left( 1 + k_1 \rho^2 + k_2 \rho^4 + k_3 \rho^6 \right)
$$

The project includes a calibration of our own RGB camera with a checkerboard. The corners $$P_j$$ of the board are known, so calibration finds the camera matrix, the distortion $$d$$ and the pose of the board in each image $$i$$ that best explain where the corners $$p_{ij}$$ were seen:

$$
\min_{K, d, R_i, t_i} \; \sum_i \sum_j \left\Vert p_{ij} - \pi\left( K, d, R_i P_j + t_i \right) \right\Vert^2
$$

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Lidar_camera_fusion/checkerboard_corners.png" title="Detected checkerboard corners" alt="Detected checkerboard corners" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Lidar_camera_fusion/undistorted.png" title="Undistorted calibration image" alt="Undistorted calibration image" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the 7 × 5 inner corners found by OpenCV in one of the 15 calibration images. Right: a calibration image after removing the distortion.
</div>

Running the calibration on the 15 images in the repository gives a root-mean-square reprojection error of 0.78 pixels.

## 3. From LiDAR to image

The extrinsic calibration $$(R, t)$$ moves a LiDAR point $$P_l$$ into the camera frame. The camera matrix then projects it onto the image:

$$
\lambda \begin{bmatrix} u \\ v \\ 1 \end{bmatrix} = K \begin{bmatrix} R & t \end{bmatrix} \begin{bmatrix} P_l \\ 1 \end{bmatrix}
$$

Dividing by $$\lambda$$ gives the pixel. A point is kept if it lies in front of the camera ($$\lambda > 0$$) and inside the image. It then takes the class at that pixel:

$$
\text{class}(P_l) = \hat{c}(u, v)
$$

A LiDAR scan has far fewer points than the image has pixels. The fusion node therefore interpolates between the scan lines before projecting, which makes the colored cloud much denser than the raw scan.

## Limitations

- The labels are only as good as the segmentation. Errors in the image show up as wrong colors in 3D.
- LiDAR points behind the edge of an object can take the label of the object in front, because the two sensors see the scene from slightly different places.
- Only the part of the scan that the camera sees gets a class.

## Built with

- [DeepLabV3+](https://arxiv.org/abs/1802.02611) for segmentation
- [lidar-camera-fusion](https://github.com/EPVelasco/lidar-camera-fusion), the open-source ROS package that the projection node is based on
- ROS, OpenCV, PyTorch and PCL
