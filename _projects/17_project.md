---
layout: page
title: Mobile Robot with SLAM and a 5-Joint Arm
description: A 3D-printed robot that maps a room, finds itself on the map and drives to a goal. My BTech major project
img: assets/img/thumbs/btech_robot.jpg
tags: formatting math
importance: 3
category: work
clip: btech_robot
---

## Overview

This is my BTech major project at SRM Institute of Science and Technology, built in 2021 with Suranjana Bose and Rupesh Pathak and guided by Dr. Madhavan Shanmugavel. We designed, printed and wired a four-wheeled robot. It maps a room with a LiDAR, works out where it is on that map, and drives to a goal. A 5-joint arm with a gripper is mounted on the back.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/robot.jpg" title="The finished robot with the LiDAR in front and the arm behind it" alt="The finished robot with the LiDAR in front and the arm behind it" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/gripper.jpg" title="The arm and gripper mounted on the robot" alt="The arm and gripper mounted on the robot" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The finished robot. The LiDAR sits at the front, and the arm is bolted on behind it.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/btech_robot/drive.mp4" class="img-fluid w-100 rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  The real robot. A goal is set on the map on the laptop, and the robot drives and turns across the room.
</div>

## My part

I led the 3D modelling, the choice of components, the physical limits used by the software, and the reports. Suranjana led the assembly, calibration and simulation. Rupesh led the programming and got the hardware. All three of us supported each other's parts.

## Hardware

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/cad-robot.jpg" title="CAD model of the base" alt="CAD model of the base" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/cad-inside.jpg" title="CAD model of the base from above, without the top plate" alt="CAD model of the base from above, without the top plate" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The base in CAD. Right: the lower plate with the four Arduino Nanos, the buck converter, the two motor drivers, the battery and the four motors.
</div>

| Part        | What we used                                                           |
| ----------- | ---------------------------------------------------------------------- |
| Base        | 3D-printed plates, 304 × 254 mm, 152 mm high with the LiDAR            |
| Computer    | Raspberry Pi 4                                                         |
| Sensor      | 360° RPLIDAR                                                           |
| Motors      | Four DC geared motors with encoders, 60 rpm, 10.4 kg·cm                |
| Electronics | Arduino Nanos, L298N motor drivers, buck converter, 12 V battery       |
| Arm         | 5 servo joints and a gripper, 3D printed, with a reach of up to 372 mm |

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/electronics.jpg" title="The lower plate with motors and electronics during the build" alt="The lower plate with motors and electronics during the build" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/chassis.jpg" title="The assembled base before the arm was added" alt="The assembled base before the arm was added" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The build. Left: motors, drivers and controllers on the lower plate. Right: the closed base, before the arm. Photo on the right by Rupesh Pathak.
</div>

Each Arduino Nano sits on its own small board that we soldered by hand, so a controller can be swapped without rewiring the robot.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/schematic.png" title="Schematic of the four Arduino Nano boards" alt="Schematic of the four Arduino Nano boards" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/board-front.jpg" title="One soldered Arduino Nano board" alt="One soldered Arduino Nano board" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The circuit of the four boards, and one of them finished. Photo by Rupesh Pathak.
</div>

### The arm

The arm has three joints that bend and two that rotate. The base turns the whole arm, and the last joints aim the gripper. Two printed gears make both fingers close together, so one small servo is enough for the gripper.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/cad-arm.jpg" title="CAD model of the arm from the side" alt="CAD model of the arm from the side" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/arm.jpg" title="The printed arm on the bench with its servos" alt="The printed arm on the bench with its servos" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The arm in CAD and on the bench. Photo on the right by Rupesh Pathak.
</div>

## How it navigates

The software runs on ROS. The robot first builds a map. After that, it uses the saved map to find itself and to plan.

### Step 1: Build a map

The map is a grid. Every cell stores how likely it is to be occupied. A laser beam makes the cell where it ends more likely to be a wall, and the cells it passes through more likely to be free. With log-odds $$l$$, each new scan $$z_t$$ is a simple addition:

$$
l_t = l_{t-1} + \log \frac{p(m \mid z_t, x_t)}{1 - p(m \mid z_t, x_t)} - l_0
$$

Here $$m$$ is the cell, $$x_t$$ is the pose of the robot, and $$l_0$$ is the value for a cell that has not been seen.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/map.jpg" title="Map of the real room" alt="Map of the real room" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/btech_robot/localization.jpg" title="Pose guesses and planned path on the map of the real room" alt="Pose guesses and planned path on the map of the real room" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the map of the real room. Black is a wall or an object, light gray is free. Right: the robot on that map. The red arrows are its pose guesses, and the green line is a planned path.
</div>

### Step 2: Find the robot on the map

Adaptive Monte Carlo Localization (AMCL) keeps many guesses of the pose, called particles. They move with the wheel odometry. Each one is then weighted by how well the laser scan fits the map from that pose:

$$
w^{[i]} \propto p\left(z_t \mid x_t^{[i]}, m\right)
$$

Good guesses are kept and copied, and bad ones disappear. The number of particles adapts: many while the robot is unsure, fewer once they agree.

### Step 3: Plan and drive

Two planners share the work:

- **Global planner (Navfn).** It finds the cheapest path over the whole map with Dijkstra's algorithm. We chose it over the Carrot Planner, which cannot handle complicated rooms.
- **Local planner (DWA).** It tries many pairs of forward speed $$v$$ and turning speed $$\omega$$ that the motors can reach, simulates each a short time ahead, and drives with the best one. We chose it over the TEB planner, which needs more computing power.

DWA picks the pair with the lowest cost. The cost adds up the distance to the path, the distance to the goal and the closeness to obstacles:

$$
\min_{v, \omega} \; \alpha \, d_{\text{path}} + \beta \, d_{\text{goal}} + \gamma \, c_{\text{obstacle}}
$$

## Testing in simulation

We also tested the navigation in Gazebo, with a model of the base made from the CAD. In this run, a box is dropped into the room after the map was made. The LiDAR sees it, and the robot drives around it.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/btech_robot/simulation.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  The simulation at three times the speed. Left: the room in Gazebo, with the laser scan in blue. Right: the saved map in RViz, which does not contain the box.
</div>

## Results

- The base mapped a real room and drove by itself towards a goal set on that map.
- In simulation, it also avoided an obstacle that was not on the map.
- The arm was built and mounted on the robot. The recordings here show the driving, not the arm picking something up.
