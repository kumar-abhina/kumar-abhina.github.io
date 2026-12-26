---
layout: page
title: Point Cloud Alignment with ICP
description: Two 3D point clouds of the same object lined up with the iterative closest point algorithm, written with NumPy
img: assets/img/thumbs/icp.jpg
tags: formatting math
importance: 4
category: work
clip: icp
---

<a href="https://github.com/kumar-abhina/ICP-Point-Cloud-Alignment">GitHub</a>

## Overview

This project lines up two 3D point clouds of the same object with the iterative closest point (ICP) algorithm. The object is a bunny, and each cloud has 5,750 points. The code is written with NumPy. SciPy is only used to find nearest neighbors.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/icp/iterations.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  The real iterations of the algorithm. Cloud X moves onto cloud Y, and the distance between them falls. The motion between two iterations is filled in, and the view turns slowly.
</div>

## How it works

ICP looks for the rotation $$\mathbf{R}$$ and the translation $$\mathbf{t}$$ that move cloud X onto cloud Y. If it were known which points belong together, the motion could be computed directly. If the motion were known, the pairs would be easy to find. ICP starts with neither and improves both in turns.

### Step 1: Match the points

Every point $$\mathbf{x}_i$$ is moved with the current estimate and matched with its nearest point in Y:

$$
c(i) = \arg\min_j \left\lVert \mathbf{y}_j - (\mathbf{R}\mathbf{x}_i + \mathbf{t}) \right\rVert
$$

Pairs that are further apart than 0.25 are left out. A k-d tree makes this search fast.

### Step 2: Find the best motion for these pairs

For $$K$$ pairs $$(\mathbf{x}_k, \mathbf{y}_k)$$, the best motion has the smallest sum of squared distances:

$$
\min_{\mathbf{R}, \mathbf{t}} \; \sum_{k=1}^{K} \left\lVert \mathbf{y}_k - (\mathbf{R}\mathbf{x}_k + \mathbf{t}) \right\rVert^2
$$

**The translation.** For a fixed $$\mathbf{R}$$, the derivative with respect to $$\mathbf{t}$$ must be zero. This gives the translation from the centers $$\bar{\mathbf{x}}$$ and $$\bar{\mathbf{y}}$$ of the matched points:

$$
\mathbf{t} = \bar{\mathbf{y}} - \mathbf{R}\bar{\mathbf{x}}
$$

**The rotation.** With $$\tilde{\mathbf{x}}_k = \mathbf{x}_k - \bar{\mathbf{x}}$$ and $$\tilde{\mathbf{y}}_k = \mathbf{y}_k - \bar{\mathbf{y}}$$, the sum becomes:

$$
\sum_{k} \left\lVert \tilde{\mathbf{y}}_k - \mathbf{R}\tilde{\mathbf{x}}_k \right\rVert^2 = \sum_k \left( \lVert \tilde{\mathbf{y}}_k \rVert^2 + \lVert \tilde{\mathbf{x}}_k \rVert^2 \right) - 2 \, \text{tr}\left( \mathbf{R}^\top \mathbf{W} \right), \qquad \mathbf{W} = \sum_k \tilde{\mathbf{y}}_k \tilde{\mathbf{x}}_k^\top
$$

Only the last term depends on $$\mathbf{R}$$, so the trace must be as large as possible. The singular value decomposition of $$\mathbf{W}$$ gives the answer:

$$
\mathbf{W} = \mathbf{U}\mathbf{S}\mathbf{V}^\top, \qquad \mathbf{R} = \mathbf{U}\mathbf{V}^\top
$$

If $$\det(\mathbf{U}\mathbf{V}^\top) = -1$$, the result is a mirror image. The sign of the last row of $$\mathbf{V}^\top$$ is then flipped to get a real rotation.

### Repeat

Better motion gives better matches, and better matches give better motion, until nothing changes. The pairs always use the original points of X. Each result is therefore the complete motion from X to Y and replaces the last one.

## Results

|                                      | Before | After 50 iterations |
| ------------------------------------ | ------ | ------------------- |
| RMS distance from X to Y             | 0.248  | 0.007               |
| Points of X with a match within 0.25 | 57%    | 100%                |

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/icp/alignment.png" title="Point clouds before and after ICP" alt="Two bunny point clouds, apart before ICP and on top of each other after it" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Both clouds before and after ICP.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/icp/convergence.png" title="Convergence" alt="The RMS distance falls from 0.25 to 0.007, and the share of matched points rises from 57 to 100 percent" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  RMS distance and share of matched points after every iteration.
</div>

The distance stops changing after 37 iterations.

As a second check, cloud X was moved by a known rotation and translation, with a little noise added. ICP found the rotation to within 0.004 degrees and the translation to within 0.00004.

## Limitations

- **It needs a rough start.** ICP begins with no motion at all. If the clouds are far apart or strongly rotated, it can settle on a wrong alignment.
- **The matching distance depends on the data.** It must fit the size of the object and the first offset.
- **It always runs all iterations.** There is no early stop.
