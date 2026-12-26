---
layout: page
title: Structure From Motion
description: 3D reconstruction based on sequence of images
img: /assets/img/SFM/SFM_thumb.gif
tags: formatting math
importance: 1
category: work
---

<a href="https://github.com/kumar-abhina/Structure-From-Motion_using_Bundle_Adjustment">GitHub</a> \
This project details a novel approach for Structure from Motion based on optical flow and factorization for the reconstruction of surfaces with few textures. 
An original image search and grouping strategy allows the reconstruction of each 3D scene point using a large set of 2D homologous points extracted from a reference image
and its superimposed images acquired from different viewpoints. \
Factorization method based on Cholesky decomposition was used here. The features were detected using SIFT feature detection. \
After these features were detected the **Sparse Optical Flow** was used to track these features over the images. \
**Sparse Optical Flow** - Let's assume you have a pixel with intensity function as $$I(x,y,t)$$ where x,y is the pixel coordinate and t is the time frame. Now after a certain amount of time, the pixel intensity shifted to a new location, then the new location of this pixel intensity will be equal to...

$$
    I(x,y,t) = I(x + \Delta x,y + \Delta y,t + \Delta t)
$$

Using Taylor series expansion we can rewrite the equation as.

$$
    I(x,y,t) - I(x + \Delta x,y + \Delta y,t + \Delta t) = 0
$$

$$
    I_x' u + I_y' v = -I_t'
$$

Where $$u = \frac{dx}{dt}$$ and $$v = \frac{dy}{dt}$$
Hence the pixel motion between two consecutive frames can be written as.

$$
    I_1 - I_2 \approx I_x' u + I_y' v + I_t'
$$

<div class="row mt-3">
    <div class="col-sm mt-3 mt-md-0">
        {% include video.liquid path="assets/img/SFM/SFM_pipeline.webm" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true %}
    </div>
</div>

The above implementation has the limitations below.

1. Accumulation of errors.
    - Optical flow methods estimate motion locally on a per-pixel basis, and errors in pixel-level motion estimates can accumulate over time, leading to drift in the reconstructed 3D structure.
2. No Global Consistency:
    - Optical flow lacks global consistency across frames, making it challenging to ensure that the reconstructed 3D structure maintains accuracy and coherence over time.

Bundle Adjustment (BA) solves these errors and performs global optimization.

# A brief note on Bundle Adjustment.
BA is a non-linear method for solving the problem of simultaneously refining a set of initial camera and 3D scene parameters, so that the projected 3D points are as close as possible to the observed 2D points. The goal is to minimize the reprojection error. The reprojection error is the difference between the projected 3D points and the observed 2D points. The reprojection error is minimized using Levenberg-Marquardt algorithm. The reprojection error is given by:

$$
    \epsilon = \sum_{i=1}^{N} \sum_{j=1}^{M} \left\| \mathbf{u}_{ij} - \pi \left( \mathbf{P}_i \mathbf{X}_j \right) \right\|^2
$$

, where $$\mathbf{u}_{ij}$$ is the $$j^{th}$$ observed 2D point in the $$i^{th}$$ image, $$\mathbf{P}_i$$ is the camera matrix of the $$i^{th}$$ image and $$\mathbf{X}_j$$ is the $$j^{th}$$ 3D point. $$\pi$$ is the projection function which projects the 3D point to the image plane. The projection function is given by:

$$
    \pi \left( \mathbf{P_i} \mathbf{X_j} \right) = \frac{1}{\mathbf{P_{i_{3}}} \mathbf{X_{j_{3}}}} \begin{bmatrix} \mathbf{P_{i_{1}}} \mathbf{X_{j_{1}}} \\ \mathbf{P_{i_{2}}} \mathbf{X_{j_{2}}} \end{bmatrix}
$$

Now the measurement variable $$\mathbf{z}$$ is given by:

$$
    \mathbf{z} = h \left( \mathbf{u}_{ij}, \mathbf{X}_j \right) 
$$

, where $$h$$ is the measurement function which is given by:

$$
    h (\mathbf{u_{ij}}, \mathbf{X_j}) = \mathbf{u_{ij}} - \pi( \mathbf{P_i} \mathbf{X_j} )
$$

Furthermore, the Jacobian of the measurement function is given by:

$$
    \mathbf{H} = 
    \begin{bmatrix} 
        \frac{\partial h_1}{\partial \mathbf{P}_i} & \frac{\partial h_1}{\partial \mathbf{X}_j} \\
        \frac{\partial h_2}{\partial \mathbf{P}_i} & \frac{\partial h_2}{\partial \mathbf{X}_j}
    \end{bmatrix}
$$

The error function is given by:

$$
    \mathbf{e} = \mathbf{z} - h \left( \mathbf{u}_{ij}, \mathbf{X}_j \right)
$$

The main idea is to minimize this error function which is a non-linear function. We can use any other non-linear optimization methods like Gauss-Newton, Levenberg-Marquardt, etc. I have used Levenberg-Marquardt algorithm provided by the GTSAM library. For this specific problem there are two Jacobians formed, which are nothing but the partial derivatives of the poses and landmarks. The Jacobian of the poses is given by:

$$
    \frac{\partial \mathbf{e}}{\partial \mathbf{P}_i} = \frac{\partial \mathbf{e}}{\partial \mathbf{z}} \frac{\partial \mathbf{z}}{\partial \mathbf{P}_i} = - \frac{\partial \mathbf{e}}{\partial \mathbf{z}} \frac{\partial h}{\partial \mathbf{P}_i}
$$

The Jacobian of the landmarks is given by:

$$
    \frac{\partial \mathbf{e}}{\partial \mathbf{X}_j} = \frac{\partial \mathbf{e}}{\partial \mathbf{z}} \frac{\partial \mathbf{z}}{\partial \mathbf{X}_j} = - \frac{\partial \mathbf{e}}{\partial \mathbf{z}} \frac{\partial h}{\partial \mathbf{X}_j}
$$

We combine the Jacobians of the poses and landmarks to form the Hessian Matrix used in either Gauss-Newton or Levenberg-Marquardt algorithm. The Hessian Matrix is given by:

$$
    \mathbf{H} = \mathbf{J}^T \mathbf{J}
$$

, where $$\mathbf{J}$$ is the Jacobian matrix. The Jacobian matrix is given by:

$$
    \mathbf{J} = \begin{bmatrix} \frac{\partial \mathbf{e}}{\partial \mathbf{P}_1} & \frac{\partial \mathbf{e}}{\partial \mathbf{P}_2} & \cdots & \frac{\partial \mathbf{e}}{\partial \mathbf{P}_N} & \frac{\partial \mathbf{e}}{\partial \mathbf{X}_1} & \frac{\partial \mathbf{e}}{\partial \mathbf{X}_2} & \cdots & \frac{\partial \mathbf{e}}{\partial \mathbf{X}_M} \end{bmatrix}
$$

Dealing with this Hessian matrix is computationally expensive, as even for small number of poses this matrix can get dense. So we use the Schur Complement to reduce the size of the Hessian matrix or basically make it sparse in a way without losing any information. 

Read more about Bundle Adjustment [here](https://www.cs.cmu.edu/~kaess/vslam_cvpr14/media/VSLAM-Tutorial-CVPR14-A13-BundleAdjustment.pdf). 

The GitHub repository linked above contains the code for this project. As it was difficult to write and visualise the results in `.ipynb` file, the complete working code is written in the [main.py](https://gitlab.com/mewada.y/eece7150/-/blob/main/HW5/Scripts/main.py?ref_type=heads) file. Below is the output I got using bundle adjustment. The 3D structure somewhat resembles that of Buddha. The optimizer tried to minimize the reprojection error up to 420 pixels which is still more as the 3D points are scaled.  

# Output

<div class="row">
  <div class="column">
    <img src="/assets/img/SFM/output.png" alt="Point cloud and camera poses before bundle adjustment" width="700" class="img-fluid">
  </div>
  <div class="column">
    <img src="/assets/img/SFM/after_BA_pointcloud_and_camera.png" alt="Point cloud and camera poses after bundle adjustment" width="700" class="img-fluid">
  </div>
  <div class="column">
    <img src="/assets/img/SFM/camera_pose_after_BA.png" alt="Camera poses after bundle adjustment" width="700" class="img-fluid">
  </div>
  <div class="column">
    <img src="/assets/img/camera_poses.png" alt="Camera poses with bundle adjustment (green) and without (red)" width="700" class="img-fluid">
  </div>
</div>

# How 3D points are obtained in this code?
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
    - Then an exhaustive search is performed to find if the filtered keypoints were previously in the dictionary or not, if not then it is added to the    dictionary. If it was in the dictionary then its corresponding 3D point and its index is obtained.
    - The new keypoints are again filtered based on the found matched points from the dictionary.
    - Those points are used to obtain the relative Camera poses and this time `cv2.solvePnPRansac()`
    - For the obtained rotation and translation, the 3D points are triangulated using `cv2.triangulatePoints()`.
    - The new 3D points are added to the dictionary and the corresponding 2D points are added to the class object, after checking if the 3D point is already in the dictionary or not.

3. The above steps are repeated for all the pairs of images. And finally Bundle Adjustment is performed using `gtsam` library.

The graph optimization was able to reduce the pixel reprojection error from 1400 to 600 pixels, which is still more. The reason for this is that the 3D points are scaled. The 3D points are scaled because the camera poses are obtained using `cv2.solvePnPRansac()` which gives the camera pose up to a scale factor. So the 3D points are scaled. The graph optimization tries to minimize the reprojection error by adjusting the camera poses and the 3D points. But as the 3D points are scaled, the optimizer is not able to reduce the reprojection error below 600 pixels.
