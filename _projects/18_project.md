---
layout: page
title: Mobile Manipulation with Reinforcement Learning
description: A LoCoBot that learns to drive to objects and pick them up, using their 3D shape and pose. My master's project
img: assets/img/thumbs/mobile_manipulation.jpg
tags: formatting math
importance: 2
category: work
---

## Overview

This is my master's project at Northeastern University (EECE 7945, December 2024), guided by Prof. Robert Platt. The robot is a LoCoBot WX250S: a small driving base with an arm and a depth camera. It has to find objects on the floor, drive to them and pick them up, and it learns this by trying.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/mug-lift.jpg" title="The LoCoBot holding a red mug by its handle" alt="The LoCoBot holding a red mug by its handle" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The LoCoBot holds a red mug by its handle. The box behind it is an obstacle.
</div>

The project builds on two earlier works:

- **[ReLMM](https://arxiv.org/abs/2107.13545)** by Charles Sun and others at UC Berkeley. It splits the task into two policies, one for driving and one for grasping, and trains both on the real robot. The training scheme and both base policies come from there.
- **[Interaction Warping](https://arxiv.org/abs/2306.12392)** by Ondrej Biza and others, a paper I co-authored. It estimates the full shape and pose of an object from a partial view. It has [its own page](/projects/6_project/).

My part was to bring them together: the grasping policy sees the shape and pose of the object, and the driving policy knows the map and where the objects are.

## The robot and the simulator

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/robot.jpg" title="The LoCoBot with its arm folded, next to two mugs" alt="The LoCoBot with its arm folded, next to two mugs" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The robot. The depth camera sits on the mast, above the arm and the round driving base.
</div>

I first tried a UR5 and a Franka arm in Isaac Sim, but the setup was hard to get stable. I then moved to the LoCoBot, with PyBullet as the simulator.

## Grasping

### Step 1: Start from ReLMM

Six networks $$G_1, \dots, G_6$$ look at the camera image $$o$$ and predict how likely a grasp $$a$$ is to succeed. Each try is labeled 1 or 0, and the networks learn from these labels. Where they disagree, the robot is unsure, so the score adds a bonus for disagreement:

$$
\tilde{G}(o, a) = \alpha \, \mathbb{E}\left[G_i(o, a)\right] + \beta \, \sigma\left(G_i(o, a)\right)
$$

Grasps with a higher score are picked more often. This way, the robot uses what it knows and still explores.

### Step 2: Estimate shape and pose

A camera sees only one side of a mug. Interaction Warping fills in the rest. It takes a standard mug $$X$$ and bends, scales, rotates and moves it until it fits the points the camera sees:

$$
Y = \left[\left(X + W v\right) \odot s\right] R^\top + t
$$

Here $$v$$ bends the shape, $$s$$ is the size, $$R$$ is the rotation and $$t$$ is the position. This step takes about 12 seconds per object.

### Step 3: Score the geometry

The completed shape says more about a good grasp than the image alone. A geometry score combines two questions:

- **Is the gripper lined up with the object?** The main axis of the object is the direction in which its points spread the most, found with principal component analysis (PCA).
- **Is there enough surface to hold?** The score compares the stable contact area with the whole surface.

It is added to the ReLMM score with a weight $$\gamma$$:

$$
\tilde{G}_{\text{new}}(o, a) = \tilde{G}(o, a) + \gamma \, \text{Geometry}(o, a)
$$

The grasp also gains height and gripper rotation. In ReLMM, it is only a position on the floor.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/gripper.jpg" title="Close-up of the gripper around an orange block" alt="Close-up of the gripper around an orange block" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The gripper closes around a wooden block. The black and white marker is on the arm, just above the fingers.
</div>

## Driving

The driving policy sets the forward and turning speed of the base. It is trained with Soft Actor-Critic (SAC). Besides the camera image, it gets the pose of the object, the map and the object positions.

At every step, the robot asks the grasping policy how promising a grasp is from here. The better the score, the more likely it tries one. The reward is that same chance of success, minus 1 for the time used:

$$
r(o) = P\left(\text{grasp} \mid o\right) - 1
$$

So the robot is pushed to reach a good grasping position quickly.

## Training

There are two ways to start, both from ReLMM:

- **Stationary:** an object is placed in front of the robot. The base stands still, and only the grasp is practiced.
- **Autonomous:** the robot drives and grasps from the beginning, without help. It practices more grasps early on, and fewer later.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/start-1.jpg" title="The robot reaching towards the floor with blocks nearby" alt="The robot reaching towards the floor with blocks nearby" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/start-2.jpg" title="The robot at the far edge of the floor, away from the blocks" alt="The robot at the far edge of the floor, away from the blocks" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Two starting positions. Left: blocks are within reach of the arm. Right: the robot has to drive first.
</div>

## Tests on the real robot

I tested the robot on an open floor and on a floor with cardboard boxes in the way. The objects were small wooden blocks, cups and bowls, placed at random positions and angles.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/block-obstacles.jpg" title="The robot grasping a green block between two boxes" alt="The robot grasping a green block between two boxes" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/block-carry.jpg" title="The robot holding a green block between two boxes" alt="The robot holding a green block between two boxes" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Blocks between obstacles. Left: grasping a green block. Right: holding it up.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/mug-rim.jpg" title="The robot grasping a red mug at the rim" alt="The robot grasping a red mug at the rim" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/mobile_manipulation/blue-mug.jpg" title="The robot grasping a blue mug" alt="The robot grasping a blue mug" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Mugs are harder than blocks, because a grasp has to fit the rim or the handle.
</div>

This page shows how the system works and what the tests looked like. It does not give success rates.

## References

- C. Sun, J. Orbik, C. Devin, B. Yang, A. Gupta, G. Berseth, S. Levine. [Fully Autonomous Real-World Reinforcement Learning with Applications to Mobile Manipulation](https://arxiv.org/abs/2107.13545).
- O. Biza, S. Thompson, K. R. Pagidi, A. Kumar, E. van der Pol, R. Walters, T. Kipf, J.-W. van de Meent, L. L. S. Wong, R. Platt. [One-shot Imitation Learning via Interaction Warping](https://arxiv.org/abs/2306.12392).
