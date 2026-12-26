---
layout: page
title: Homography Estimation and Image Stitching
description: Panoramic image stitching of a set of consecutive images using feature matching and homography estimation
img: assets/Projects/image_stiching/church.gif
tags: formatting math
importance: 3
category: work
anim: stitching
animations: true
---

<a href="https://github.com/yashmewada9618/Image-Mosaicing">GitHub</a>

## Overview

This project demonstrates the creation of a seamless panoramic image from a set of 5 images captured by rotating the camera at one place and refining the Homography estimation between them for image stitching task. The process leverages robust feature detection, matching, homography estimation with RANSAC, and final image stitching with blending techniques to minimize seams.

{% include animation.liquid scene="stitching" label="Five photos of a church fly from a row into one panorama" %}

<div class="caption">
  The five photos and the homographies between them, estimated again for this animation with SIFT matches and RANSAC. The middle photo stays as it is, and the others are warped into its view.
</div>

## Pipeline Details

### 1. Image Preprocessing

- **Grayscale Conversion:** All images are converted to grayscale to simplify processing.
- **Corner Detection:** The Harris corner detection algorithm is applied to identify prominent corner features.
- **Corner Response Calculation:** The Harris R function quantifies the strength of detected corners.

The Harris detector asks how much the image changes when a small window moves by $$(\Delta x, \Delta y)$$. With the first-order Taylor expansion of the intensity $$I$$, that change is:

$$
E(\Delta x, \Delta y) \approx \begin{bmatrix} \Delta x & \Delta y \end{bmatrix} M \begin{bmatrix} \Delta x \\ \Delta y \end{bmatrix}, \qquad
M = \sum_{\text{window}} \begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}
$$

At a corner, the window changes in every direction, so both eigenvalues $$\lambda_1, \lambda_2$$ of $$M$$ are large. The Harris response measures this without computing them:

$$
R = \det(M) - k \, \text{tr}(M)^2 = \lambda_1 \lambda_2 - k \, (\lambda_1 + \lambda_2)^2
$$

$$R$$ is large at a corner, negative on an edge and close to zero in a flat area. Non-maximum suppression then keeps only the strongest response in each neighborhood.

### 2. Feature Matching

<div class="row">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/2_3_inliers.jpg" title="Inliers" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/featured.gif" title="Feature matching" class="img-fluid rounded z-depth-1" %}
  </div>
</div>

- **Descriptor Extraction:** Feature descriptors are extracted from the detected corner points.
- **Normalized Cross Correlation (NCC):**  
  Correspondences between images are established using NCC, defined as after getting the correspondence we need to filter out the wrong correspondences such as outlier:

  $$
  NCC = \frac{\sum_{i=1}^{25} x(i) \, y(i)}{\sqrt{\left(\sum_{i=1}^{25} x(i)^2\right) \left(\sum_{i=1}^{25} y(i)^2\right)}}
  $$

### 3. Homography Estimation with RANSAC

- **Random Sampling:**  
  A minimal set of 4 matching points is randomly selected to compute a candidate homography matrix $$H$$.

- **Inlier/Outlier Filtering:**  
  For each candidate homography, the reprojection error for a correspondence is computed as:

  $$
  e_i = \left\| \mathbf{x}'_i - H\,\mathbf{x}_i \right\|
  $$

  A correspondence is classified as an inlier if $$e_i < \epsilon$$, where $$\epsilon$$ is a predetermined error threshold. The inlier count is given by:

  $$
  \text{inlier count} = \sum_{i=1}^{N} \mathbb{I}(e_i < \epsilon)
  $$

  Here, $$\mathbb{I}(\cdot)$$ is the indicator function that returns 1 if the condition is met, and 0 otherwise.

- **Iteration and Model Selection:**  
  RANSAC iterates to find the best homography. The number of iterations $$k$$ required to achieve a desired probability $$p$$ of selecting an outlier-free subset (given an outlier ratio $$\delta$$ and a sample size $$n$$) is estimated by:

  $$
  k = \frac{\log(1-p)}{\log\left(1-(1-\delta)^n\right)}
  $$

  The candidate homography with the highest inlier count is chosen for further processing.

### 4. Image Rectification, Stitching, and Blending

- **Warping:**  
  Each image is warped into a common coordinate frame using the estimated homography matrices. I took the middle image as the reference, calculated the homographies on both sides of it, and warped the other images to its perspective, stitching from both sides.

- **Stitching:**  
  The warped images are stitched together to form a continuous panorama.

- **Blending:**  
  Overlapping regions are blended using techniques that smooth transitions and minimize visible seams, resulting in a cohesive final image. There are many blending techniques that can be used, such as alpha blending and weighted average blending.

  With weights $$w_i$$ that fall off toward the edge of each image, the weighted average of the overlapping images $$I_i$$ is:

  $$
  I(x, y) = \frac{\sum_i w_i(x, y) \, I_i(x, y)}{\sum_i w_i(x, y)}
  $$

  Alpha blending is the case of two images with constant weights $$\alpha$$ and $$1 - \alpha$$.

### 5. Constructing the Panorama from 5 Images

- **Feature Matching and RANSAC Filtering:**  
  Feature correspondences between each adjacent pair of images are established, and RANSAC is used to determine inliers, discarding outliers to accurately estimate the homography matrix.
- **Homography Estimation and Image Rectification:**  
  Using the inlier set, the homography matrix is computed for each image pair, and images are rectified accordingly.
- **Final Stitching and Blending:**  
  The rectified images are then stitched together in sequence. Advanced blending techniques ensure a smooth transition across image boundaries.

## Homography Matrix

For any two images of the same planar scene, the mapping between corresponding pixel coordinates is given by the homography matrix:

$$
\begin{bmatrix} lx' \\ ly' \\ 1 \end{bmatrix} =
\begin{bmatrix} h_{11} & h_{12} & h_{13} \\ h_{21} & h_{22} & h_{23} \\ h_{31} & h_{32} & h_{33} \end{bmatrix}
\begin{bmatrix} rx \\ ry \\ 1 \end{bmatrix}
$$

Here, $$(lx', ly')$$ are the coordinates in the left image and $$(rx, ry)$$ are the corresponding coordinates in the right image.

### Solving for the homography

Both sides are only equal up to scale, so each pair is written out and divided by the third row. For one match $$(x, y) \to (x', y')$$, where $$(x', y')$$ is the pixel in the left image:

$$
x' = \frac{h_{11} x + h_{12} y + h_{13}}{h_{31} x + h_{32} y + h_{33}}, \qquad
y' = \frac{h_{21} x + h_{22} y + h_{23}}{h_{31} x + h_{32} y + h_{33}}
$$

Multiplying by the denominator gives two linear equations in the nine entries $$h = (h_{11}, h_{12}, \dots, h_{33})^T$$:

$$
\begin{bmatrix}
-x & -y & -1 & 0 & 0 & 0 & x' x & x' y & x' \\
0 & 0 & 0 & -x & -y & -1 & y' x & y' y & y'
\end{bmatrix} h = 0
$$

The scale of $$H$$ is free, so it has 8 unknowns. Each match gives 2 equations, which is why RANSAC samples exactly 4 matches. With all inliers stacked into $$A$$, the solution is:

$$
\min_h \; \Vert A h \Vert^2 \quad \text{subject to} \quad \Vert h \Vert = 1
$$

It is the right singular vector of $$A$$ that belongs to the smallest singular value.

### Visual Results After RANSAC Filtering

These images display the feature matching results before and after applying RANSAC. The left image shows the inliers (correct matches), while the right image displays the outliers (incorrect matches):

<div class="row">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/img_3_img_4_inliers.jpg" title="Inliers" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/img_3_img_4outliers.jpg" title="Outliers" class="img-fluid rounded z-depth-1" %}
  </div>
</div>

#### Dataset 2

<div class="row">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/2_3_inliers.jpg" title="Inliers" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/2_3outliers.jpg" title="Outliers" class="img-fluid rounded z-depth-1" %}
  </div>
</div>

### Image Set for Panorama Stitching

The following set of images were used to construct the final panorama:

<div class="row">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/img_0.PNG" title="Image 0" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/img_1.PNG" title="Image 1" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/img_2.PNG" title="Image 2" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/img_3.PNG" title="Image 3" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/img_4.PNG" title="Image 4" class="img-fluid rounded z-depth-1" %}
  </div>
</div>

#### Additional Church Image Set

<div class="row">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/1.jpg" title="Church Image 1" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/2.jpg" title="Church Image 2" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/3.jpg" title="Church Image 3" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/4.jpg" title="Church Image 4" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/5.jpg" title="Church Image 5" class="img-fluid rounded z-depth-1" %}
  </div>
</div>

### Final Mosaic Results

The final panoramas after stitching and blending:

<div class="row">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/room2.gif" title="Room panorama" class="img-fluid rounded z-depth-1" %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/image_stiching/church.gif" title="Church Panorama" class="img-fluid rounded z-depth-1" %}
  </div>
</div>

## Conclusion

By integrating feature matching, RANSAC-based homography estimation, and careful stitching with blending techniques, this pipeline successfully constructs a panoramic view from a set of 5 images.
