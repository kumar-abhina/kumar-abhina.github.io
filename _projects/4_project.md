---
layout: page
title: Robot Sensing and Navigation
description: GPS, RTK and IMU drivers in ROS, sensor noise, dead reckoning of a car, and photo panoramas
img: assets/img/thumbs/dead_reckoning.jpg
tags: formatting math
importance: 4
category: work
clip: dead_reckoning
animations: true
---

<a href="https://github.com/kumar-abhina/Robot-Sensing">GitHub: Robot-Sensing</a>

## Overview

A robot has to know where it is, and every sensor that tells it so is wrong in its own way. This project looks at those errors, from the driver that reads a sensor to the path of a car. It brings together my lab work for EECE 5554, Robotics Sensing and Navigation, at Northeastern University:

1. **GPS driver:** read a GPS puck in ROS and measure how far its position wanders.
2. **RTK GNSS:** do the same with corrections from a base station.
3. **IMU driver and noise:** read a VectorNav IMU and describe its noise with the Allan deviation.
4. **GPS and IMU dead reckoning:** track a car with the IMU alone and compare the path with GPS. This is the main part.
5. **Panoramas:** calibrate a camera and stitch photos together.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/robot_sensing/dead-reckoning.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  The drive through Boston. Orange is the GPS path, and blue is the path from the IMU alone. The IMU gets the shape of the drive right, but some roads come out too short or too long. Stops are played faster.
</div>

## 1. GPS driver

The puck sends text messages over a serial port. The ROS driver picks out the `$GPGGA` messages and turns them into a position in meters:

1. Split the message into time, latitude, longitude and altitude.
2. Change the angles from degrees and minutes to degrees: $$\text{degrees} = d + \frac{m}{60}$$, with a minus sign for the west.
3. Convert latitude and longitude to UTM easting and northing.
4. Publish everything as a custom ROS message.

To see how far the readings wander, the receiver stands still for about ten minutes. The spread is the root mean square distance to the average position $$\bar{\mathbf{p}}$$:

$$
\text{spread} = \sqrt{\frac{1}{n} \sum_{i=1}^{n} \left\lVert \mathbf{p}_i - \bar{\mathbf{p}} \right\rVert^2}
$$

It shows how steady a receiver is. It does not show how close the average is to the true position.

The puck was also carried on two walks, in the open and near buildings:

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/robot_sensing/gps-walk.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  Two walks with the GPS puck. Map: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.
</div>

## 2. RTK GNSS

A second receiver, the base station, stands at a fixed point and sends corrections to the moving one. Both see nearly the same errors from the atmosphere and the satellites, so most of them cancel. The receiver then solves for the number of whole carrier waves to each satellite. If it finds whole numbers, the fix is called **fixed**. If it cannot, it stays **float** and is less exact.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/standing.png" title="Positions of a GPS puck and an RTK receiver that stand still" alt="Positions of a GPS puck and an RTK receiver that stand still" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Four recordings with a receiver that stands still. All plots have the same scale.
</div>

| Receiver | Place          | Readings | Spread | Largest distance |
| -------- | -------------- | -------- | ------ | ---------------- |
| GPS puck | Open           | 599      | 0.43 m | 0.66 m           |
| GPS puck | Partly blocked | 600      | 1.69 m | 2.29 m           |
| RTK      | Open           | 710      | 0.01 m | 0.08 m           |
| RTK      | Partly blocked | 635      | 1.20 m | 1.82 m           |

Under an open sky, RTK keeps a fixed solution in 705 of 710 readings, and the position wanders by about a centimeter. Next to buildings, signals arrive after bouncing off walls. The solution is then mostly float (524 of 635 readings) and jumps between separate groups of points, so RTK loses most of its advantage. A shorter recording in the open also had a spread of 0.52 m, because 39 of its 367 readings fell back to the simpler DGPS correction.

The receiver was also carried around a rectangle, with a fixed solution almost all the way:

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/rtk-walks.png" title="RTK tracks of two walks around a rectangle" alt="RTK tracks of two walks around a rectangle" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Two walks around a rectangle, recorded with RTK.
</div>

## 3. IMU driver and noise

The IMU driver sets the sensor to 40 messages per second and reads its `$VNYMR` messages. Each one has the yaw, pitch and roll, the magnetic field, the acceleration and the rotation rate. The driver turns the angles into a quaternion and publishes all of it.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/robot_sensing/imu-motion.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  The IMU turned by hand, at twice the real speed. The box is drawn from the orientation that the IMU reports.
</div>

The noise is measured by leaving the IMU still for about five hours. The **Allan deviation** compares the averages of neighboring blocks of time. For blocks of length $$\tau$$ with averages $$\bar{y}_k$$:

$$
\sigma(\tau) = \sqrt{\frac{1}{2} \left\langle \left( \bar{y}_{k+1} - \bar{y}_k \right)^2 \right\rangle}
$$

On a plot with logarithmic axes, each kind of noise has its own slope:

| Noise            | Slope | Read from the plot                                      |
| ---------------- | ----- | ------------------------------------------------------- |
| Random walk      | -1/2  | $$N = \sigma$$ on this line at $$\tau = 1$$             |
| Bias instability | 0     | $$B = \sigma_{\text{flat}} \,/\, \sqrt{2 \ln 2 / \pi}$$ |
| Rate random walk | +1/2  | $$K = \sigma$$ on this line at $$\tau = 3$$             |

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/allan-gyro.png" title="Allan deviation of the gyro with the random walk lines" alt="Allan deviation of the gyro with the random walk lines" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/allan-accel.png" title="Allan deviation of the accelerometer with the bias instability lines" alt="Allan deviation of the accelerometer with the bias instability lines" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the gyro. The noise averages out over the whole range. Right: the accelerometer. After about 100 seconds, longer averages make it worse.
</div>

The gyro has a random walk of about $$10^{-4}$$ rad/s for one second of averaging. The accelerometer curves turn upwards after 50 to 100 seconds, because the bias itself drifts. This is why the next part cannot simply integrate the acceleration.

## 4. GPS and IMU dead reckoning

A car drives through Boston for 21 minutes with a GPS and an IMU, recorded at 2 and 20 readings per second. Dead reckoning uses only the IMU: the heading and the speed give a small step at each moment, and all steps together give the path. GPS is used to check the result.

### Step 1: Calibrate the compass

The magnetometer measures the Earth's field, which gives the heading. The car adds its own disturbances. When it drives in circles, a perfect sensor would draw a circle around zero. Two effects change that:

- **Hard iron:** magnets and magnetized parts add a constant field, which moves the center of the circle.
- **Soft iron:** other metal bends the field, which turns the circle into a rotated ellipse.

{% include animation.liquid scene="magnetometer" label="Magnetometer readings form an off-center ellipse, move to the origin and become a circle" legend="blue:Magnetometer readings|orange:Circle around zero" %}

<div class="caption">
  Both corrections on the recorded readings, from 80 seconds of driving in circles.
</div>

An ellipse is fitted to the readings $$(x, y)$$ with least squares:

$$
a x^2 + b x y + c y^2 + d x + e y + f = 0, \qquad 4ac - b^2 > 0
$$

Its shape gives the center $$\mathbf{c}$$, the long and short half axes $$r_1$$ and $$r_2$$, and the angle $$\theta$$. Each reading $$\mathbf{m}$$ is moved to zero, turned, scaled along the long axis and turned back:

$$
\mathbf{m}' = \mathbf{R}(\theta) \begin{bmatrix} r_2 / r_1 & 0 \\ 0 & 1 \end{bmatrix} \mathbf{R}(\theta)^\top (\mathbf{m} - \mathbf{c})
$$

The fit gives a center of (-0.021, 0.221) gauss, half axes of 0.093 and 0.079 gauss, and an angle of 30 degrees. The long axis is 1.18 times the short one before the correction, and they are equal after it.

### Step 2: Combine compass and gyro

There are two ways to get the heading $$\psi$$:

$$
\psi_{\text{compass}} = \operatorname{atan2}(-m'_y, m'_x), \qquad \psi_{\text{gyro}}(t) = \int_0^t \omega_z \, ds
$$

The z axis of the IMU points down, so the gyro counts turns to the right as positive. The minus sign makes the compass count the same way.

The compass does not drift, but it is noisy. The gyro is smooth, but its small errors add up. A complementary filter takes the slow changes from the compass and the fast changes from the gyro. Both parts use the same low-pass filter $$L$$ with a cutoff of 0.0005 Hz, so together they add up to one full heading:

$$
\psi = L(\psi_{\text{compass}}) + \left( \psi_{\text{gyro}} - L(\psi_{\text{gyro}}) \right)
$$

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/heading.png" title="Heading from the compass, the gyro and the combination of both" alt="Heading from the compass, the gyro and the combination of both" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The heading while driving. The combined heading is as smooth as the gyro, and the compass keeps it from drifting.
</div>

### Step 3: Get the speed

The speed is the integral of the forward acceleration. A small constant error $$b$$ in the acceleration grows with time:

$$
v(t) = \int_0^t \left( a(s) + b \right) ds = v_{\text{true}}(t) + b \, t
$$

Integrated directly, the speed reaches almost 730 m/s, while the car never went faster than about 10 m/s. These corrections bring it back:

1. Smooth the acceleration with a low-pass filter at 0.2 Hz.
2. Remove gravity. The IMU sits slightly tilted, so its forward axis also measures a part of gravity. With the pitch angle $$\theta$$ and the vertical acceleration $$a_z$$, the horizontal acceleration is $$a_x \cos\theta + a_z \sin\theta$$. While the car stands still, this leaves 0.01 m/s² instead of 0.56 m/s².
3. Remove the slow drift with a high-pass filter at 0.001 Hz and by subtracting a straight line.
4. Find the stops. If the acceleration hardly changes for 25 seconds, the car stands still and the speed is set to zero.
5. Between two stops, subtract the lowest value. Then subtract 1.5 m/s and set negative speeds to zero.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/speed.png" title="Speed from the IMU and from GPS, before and after the corrections" alt="Speed from the IMU and from GPS, before and after the corrections" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The speed from the IMU and from GPS. The two plots have very different scales.
</div>

After the corrections, most starts and stops match GPS, but one short stop near the end is missed. The speed itself is still off by 2.0 m/s (root mean square), and by almost 8 m/s right after that stop.

### Step 4: Add up the path

With the speed and the heading, the position east and north follows:

$$
E(t) = \int_0^t v \sin \psi \, ds, \qquad N(t) = \int_0^t v \cos \psi \, ds
$$

The heading is counted clockwise from north. The compass is not exact enough for the start direction, so a constant angle is added to match the direction of GPS over the first 40 seconds of driving. From there on, the path uses only the IMU.

### Result

Both the IMU and GPS measure a drive of about 3.3 km. This is partly luck, because roads that are too short and too long cancel out. The distance between the two paths at the same moment is:

| Median      | Largest     | At the end  |
| ----------- | ----------- | ----------- |
| about 150 m | about 255 m | about 110 m |

The IMU path has the shape of the drive: every turn is there, and it even ends with the same small loop. Single roads have the wrong length, because the speed is too low on the first one and too high on the last ones. Such errors stay in the path, because nothing corrects them afterwards.

Two things make this result look better than it would be in a moving car. The cutoff of the filter was chosen by comparing with GPS on this same drive. The filters also run over the finished recording forwards and backwards, so they use data from the future.

GPS has the opposite weakness: it does not drift, but it is slow and drops out near buildings. This is why the two are used together. My [Kalman filter project](/projects/11_project/) does this with a filter that corrects the IMU whenever GPS is available.

## 5. Panoramas

The last part is about the camera. It is first calibrated with photos of a checkerboard. With the resulting model, the corners of the board are predicted to within about 1.5 pixels in each direction.

Then overlapping photos are stitched into one picture:

1. **Find corners.** The Harris detector picks 5,000 points per photo. It looks for places where the picture changes in every direction, using the picture gradients $$I_x$$ and $$I_y$$ in a small window:

   $$
   \mathbf{M} = \sum_{\text{window}} \begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}
   $$

   A corner is a point where both eigenvalues of $$\mathbf{M}$$ are large. The photo is split into tiles, so that the points are spread over the whole picture.

2. **Match them.** Each point is compared with the points in the photo before it.
3. **Find the motion.** A transform with rotation $$\mathbf{R}$$, scale $$s$$ and shift $$\mathbf{t}$$ is fitted to the matches, and wrong matches are rejected with random samples:

   $$
   \mathbf{x}' = s \, \mathbf{R} \, \mathbf{x} + \mathbf{t}
   $$

4. **Blend.** The transforms are chained, the photo in the middle becomes the reference, and all photos are drawn onto one canvas.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/photos-lsc.jpg" title="Seven overlapping photos of a mural on a building" alt="Seven overlapping photos of a mural on a building" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/panorama-lsc.jpg" title="Panorama of the mural on the building" alt="Panorama of the mural on the building" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Seven photos of the Latinx Student Cultural Center, and the panorama made from them.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/photo-mural.jpg" title="One of four photos of a mural" alt="One of four photos of a mural" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/corners-mural.jpg" title="Harris corners on the same photo" alt="Harris corners on the same photo" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/panorama-mural.jpg" title="Panorama of a mural from four photos" alt="Panorama of a mural from four photos" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Top: one photo of a mural and the corners found on it. Bottom: four such photos stitched with only about 15 percent overlap. The seams stay visible, because the photos have different brightness.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/robot_sensing/panorama-brick.jpg" title="Panorama of a brick wall with visible stitching errors" alt="Panorama of a brick wall with visible stitching errors" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  A brick wall is hard to stitch. All bricks look alike, so many matches are wrong, and the rows do not line up.
</div>

## Credits and limits

- The driving data and the drivers of the dead reckoning lab came from Yash Mewada.
- The panorama scripts are based on the MathWorks example _Feature Based Panoramic Image Stitching_. The corner detector was provided by the course.
- The plots and the clip of the position, heading, speed and path were drawn again for this page from the recorded data, with the steps of the notebook.
- The estimate of where the IMU sits in the car is not finished, so it is left out here.
