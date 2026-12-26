---
layout: page
title: Navigation stack using IMU and RTK-GPS with ROS
description: ROS drivers for navigation stack based on IMU and GPS sensors
img: assets/Projects/Imu_and_gps/p1.png
tags: formatting math
importance: 4
category: work
---

<a href="https://github.com/kumar-abhina/Navigation_Stack_using-IMU-And-GPS">GitHub: navigation stack</a>

<a href="https://github.com/yashmewada9618/Dead-Reckoning-using-IMU">GitHub: dead reckoning</a>

Developed ROS drivers for 9 axis IMU, Standard GPS Puck and RTK based GPS device. This whole project focused on analysing different effects of environment and physical interferences on these devices. For instance comparing the performance of standard GPS device and Real Time Kinematic GPS sensor when affected with Multipath effects, performing allan variance analysis on VN-100 IMU sensor to check its rate random walk, angle random walk and bias stability. Lastly these studies were used for performing dead reckoning on top of IMU data. Algorithms used in this project were as below.

- Complementary Filter
- Trajectory Estimation
- Velocity Estimation
- Dead Reckoning
- Magnetometer Calibration

## Driver overview for GPS and IMU (VN-100)

The driver code contains the ROS nodes and launch files for starting the drivers and reading the data from both sensors.

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid path="assets/Projects/Imu_and_gps/p1.png" title="Allan deviation, accelerometer" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid path="assets/Projects/Imu_and_gps/p2.png" title="Allan deviation with bias instability, accelerometer" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid path="assets/Projects/Imu_and_gps/p3.png" title="Allan deviation, gyroscope" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid path="assets/Projects/Imu_and_gps/p4.png" title="Gyroscope readings over time" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid path="assets/Projects/Imu_and_gps/p5.png" title="Line fit over UTM data, moving and occluded" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
