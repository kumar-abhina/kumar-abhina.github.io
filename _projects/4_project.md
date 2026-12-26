---
layout: page
title: Navigation stack using IMU and RTK-GPS with ROS
description: Magnetometer calibration, yaw estimation, forward velocity and dead reckoning from IMU and GPS data recorded in a car
img: assets/Projects/Imu_and_gps/LPF_HPF_Complementary.png
tags: formatting math
importance: 4
category: work
anim: magnetometer
animations: true
---

<a href="https://github.com/kumar-abhina/Navigation_Stack_using-IMU-And-GPS">GitHub: navigation stack</a>

<a href="https://github.com/yashmewada9618/Dead-Reckoning-using-IMU">GitHub: dead reckoning</a>

## Overview

This project finds out how far a car can be tracked with an IMU, and where GPS is needed. I developed ROS drivers for a 9-axis IMU (VectorNav VN-100), a standard GPS puck and an RTK GPS receiver, and used them to record data while driving. The analysis then goes through these steps:

1. Calibrate the magnetometer for hard-iron and soft-iron distortions.
2. Estimate yaw from the magnetometer and the gyroscope, and combine the two with a complementary filter.
3. Estimate forward velocity from the accelerometer and from GPS.
4. Combine yaw and velocity to dead reckon the path of the car, and compare it with the GPS track.

The project also compares standard GPS with RTK GPS under multipath effects, and measures the noise of the IMU with an Allan variance analysis.

## 1. Magnetometer calibration

A magnetometer measures the magnetic field around it, which gives the heading relative to magnetic north. In a car, the measured field is the Earth's field plus the disturbances from the car itself, so it has to be calibrated first. When the car drives in circles, the horizontal readings $$(X, Y)$$ of a perfect sensor form a circle centered at $$(0, 0)$$. Two effects change that:

- **Hard iron:** objects that make their own magnetic field and move with the sensor, such as a speaker or magnetized iron, add a constant bias. The circle keeps its shape, but its center moves.
- **Soft iron:** metals such as nickel and iron bend the existing field. The circle becomes an ellipse, which can also be rotated.

{% include animation.liquid scene="magnetometer" label="Magnetometer readings form an off-center ellipse, move to the origin and become a circle" legend="blue:Magnetometer readings|orange:Circle around zero" %}

<div class="caption">
  Both corrections on the recorded readings. This animation finds the center and the ellipse with a least squares fit, so its numbers differ slightly from the ones below.
</div>

### Hard-iron calibration

The center of the measured shape is the bias, so it is subtracted from every reading:

$$
\alpha = \frac{X_{\text{max}} + X_{\text{min}}}{2}, \qquad \beta = \frac{Y_{\text{max}} + Y_{\text{min}}}{2}
$$

$$
X_1 = X - \alpha, \qquad Y_1 = Y - \beta
$$

<div class="row justify-content-center">
  <div class="col-sm-7 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/HIC.png" title="Hard-iron calibration" alt="Hard-iron calibration" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Magnetometer readings before (blue) and after (red) hard-iron calibration. The center moves to the origin.
</div>

### Soft-iron calibration

The ellipse is now centered, but its major axis is rotated by an angle $$\theta$$ from the X axis. With $$(X_1, Y_1)$$ a point at the end of the major axis, $$r$$ is the length of that axis:

$$
r = \sqrt{X_1^2 + Y_1^2}, \qquad \theta = \arcsin\left(\frac{Y_1}{r}\right)
$$

The rotation $$R$$ lines the ellipse up with the axes. The scale factor $$\sigma$$ is the ratio of the minor axis $$q$$ to the major axis $$r$$:

$$
R = \begin{bmatrix} \cos\theta & \sin\theta \\ -\sin\theta & \cos\theta \end{bmatrix}, \qquad v_1 = R\,v, \qquad \sigma = \frac{q}{r}
$$

Scaling one axis by $$\sigma$$ turns the ellipse into an approximate circle, and rotating back by $$-\theta$$ restores the original heading:

$$
v_{\text{cal}} = R^T \begin{bmatrix} 1 & 0 \\ 0 & \sigma \end{bmatrix} R \, v
$$

For this data, $$r = 0.2$$ and $$q = 0.15$$ Gauss, so $$\sigma = 0.75$$.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/SIC.png" title="Soft-iron calibration" alt="Soft-iron calibration" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/Magnetometer_calibration.png" title="Final calibrated magnetometer data" alt="Final calibrated magnetometer data" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the rotated readings during soft-iron calibration. Right: the final calibrated readings lie close to a circle around the origin.
</div>

## 2. Yaw estimation

### Yaw from the magnetometer

The car is not always level, so the field is first projected onto the horizontal plane with the roll $$\phi$$ and pitch $$\vartheta$$ from the IMU:

$$
\psi_{\text{mag}} = \operatorname{atan2}\left( m_z \sin\phi - m_y \cos\phi, \;\; m_x \cos\vartheta + m_y \sin\vartheta \sin\phi + m_z \sin\vartheta \cos\phi \right)
$$

### Yaw from the gyroscope

Integrating the yaw rate gives a second estimate:

$$
\psi_{\text{gyro}}(t) = \int_0^t \omega_z \, d\tau
$$

The two have opposite weaknesses. The gyroscope yaw is smooth, but a small bias in $$\omega_z$$ is integrated too, so it drifts. The magnetometer yaw does not drift, but it is noisy because it reacts to every magnetic disturbance along the road.

<div class="row justify-content-center">
  <div class="col-sm-9 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/Yaw_Angle.png" title="Yaw from the magnetometer and gyroscope" alt="Yaw from the magnetometer and gyroscope" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Yaw from the raw and calibrated magnetometer, and from the integrated gyroscope.
</div>

### Complementary filter

The complementary filter keeps the good part of each sensor:

- A **low-pass filter** on the magnetometer yaw removes its high-frequency noise (third-order Butterworth, 0.1 Hz cutoff).
- A **high-pass filter** on the gyroscope yaw removes its slow drift (third-order Butterworth, 0.0001 Hz cutoff).

The two filtered signals are then blended with a weight $$\alpha = 0.75$$. In its general form, with $$\Delta t$$ the time between samples:

$$
\psi_{k+1} = \alpha \left( \psi_k + \omega_k \, \Delta t \right) + (1 - \alpha) \, \psi_{\text{mag}, k+1}
$$

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/LPF_HPF_Complementary.png" title="Low-pass, high-pass and complementary filter yaw" alt="Low-pass, high-pass and complementary filter yaw" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/IMUYawvsCal.png" title="Complementary filter yaw and yaw computed by the IMU" alt="Complementary filter yaw and yaw computed by the IMU" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: low-pass magnetometer yaw, high-pass gyroscope yaw and the complementary filter. Right: the complementary filter and the yaw computed by the IMU itself.
</div>

## 3. Forward velocity

Forward velocity comes from two independent sources.

**Accelerometer.** The x axis of the IMU points to the front of the car, so its acceleration is integrated. The y axis is ignored, because the car does not skid sideways:

$$
v_{\text{imu}}(t) = \int_0^t \left( \ddot{x}_{\text{obs}} - \bar{a} \right) d\tau
$$

Here $$\bar{a}$$ is the mean acceleration, which removes the constant bias.

**GPS.** The distance between two fixes in UTM coordinates, divided by the time between them:

$$
v_{\text{gps}} = \frac{\sqrt{(E_{k+1} - E_k)^2 + (N_{k+1} - N_k)^2}}{t_{k+1} - t_k}
$$

A small error in the bias grows with time after integration. In the raw estimate, the velocity even becomes negative while the car stands still. The adjusted estimate corrects the acceleration for these errors and does not allow negative velocities.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/IMUrawvsGPSraw.png" title="Forward velocity before adjustment" alt="Forward velocity before adjustment" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/IMUvsGPSAdjusted.png" title="Forward velocity after adjustment" alt="Forward velocity after adjustment" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Forward velocity from the IMU and GPS, before (left) and after (right) adjustment. The curves are scaled to compare their shape, so the vertical axes are not calibrated in m/s.
</div>

## 4. Dead reckoning

Dead reckoning finds the current position from a known starting position, the heading and the velocity. The forward velocity is split into east and north parts with the yaw angle and integrated:

$$
v_e = v \sin\psi, \qquad v_n = v \cos\psi
$$

$$
x_e(t) = \int_0^t v_e \, d\tau, \qquad x_n(t) = \int_0^t v_n \, d\tau
$$

### What the accelerometer really measures

The IMU is not at the center of mass of the car, but displaced by $$r = (x_c, 0, 0)$$. With $$V$$ the velocity of the center of mass, the velocity at the sensor is:

$$
v = V + \omega \times r
$$

Differentiating in the rotating frame of the car gives the acceleration at the sensor:

$$
\ddot{x} = \dot{v} + \omega \times v = \ddot{X} + \dot{\omega} \times r + \omega \times \dot{X} + \omega \times (\omega \times r)
$$

The car only rotates around the z axis, so $$\omega = (0, 0, \omega)$$, and the cross products become:

$$
\dot{\omega} \times r = \begin{bmatrix} 0 \\ \dot{\omega} x_c \\ 0 \end{bmatrix}, \quad
\omega \times \dot{X} = \begin{bmatrix} -\omega \dot{Y} \\ \omega \dot{X} \\ 0 \end{bmatrix}, \quad
\omega \times (\omega \times r) = \begin{bmatrix} -\omega^2 x_c \\ 0 \\ 0 \end{bmatrix}
$$

Adding them up gives the two components that the accelerometer observes:

$$
\ddot{x}_{\text{obs}} = \ddot{X} - \omega \dot{Y} - \omega^2 x_c
$$

$$
\ddot{y}_{\text{obs}} = \ddot{Y} + \omega \dot{X} + \dot{\omega} \, x_c
$$

If the car does not skid ($$\dot{Y} = 0$$) and the IMU sits close to the center of mass ($$x_c \approx 0$$), these simplify to:

$$
\ddot{x}_{\text{obs}} = \ddot{X}, \qquad \ddot{y}_{\text{obs}} = \omega \dot{X}
$$

The second equation is a check on the data: the measured lateral acceleration should follow $$\omega \dot{X}$$. The plot shows that the peaks in turns line up, while $$\ddot{y}_{\text{obs}}$$ carries much more noise.

<div class="row justify-content-center">
  <div class="col-sm-9 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/YobsvswX.png" title="Observed lateral acceleration and yaw rate times forward velocity" alt="Observed lateral acceleration and yaw rate times forward velocity" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Observed lateral acceleration (blue) and yaw rate times forward velocity (orange, scaled).
</div>

### Estimating the sensor offset

Along the lateral axis, $$v = V + \omega \times r$$ reads $$v_y = V_y + \omega x_c$$, so the offset can be estimated from:

$$
x_c = \frac{v_y - V_y}{\omega}
$$

The offset is inversely proportional to $$\omega$$. Close to zero yaw rate, any noise in the velocities is divided by a very small number, so only the turns carry information about $$x_c$$.

### Trajectory

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/Trajectory.png" title="Dead-reckoned trajectory from the IMU" alt="Dead-reckoned trajectory from the IMU" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/UTM.png" title="GPS track in UTM coordinates" alt="GPS track in UTM coordinates" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the path from dead reckoning, with each axis scaled for plotting. Right: the GPS track in UTM meters.
</div>

The IMU path keeps the sequence of straights and turns, but its shape moves away from the GPS track. The reason is that yaw and velocity errors are integrated into position, so they never cancel out. This is why GPS and IMU are normally fused, which is the topic of my [Kalman filter project]({% link _projects/11_project.md %}).

## 5. IMU noise: Allan variance

The noise of the VN-100 was measured with a stationary recording of about five hours. The Allan deviation compares the averages of neighboring time windows of length $$\tau$$:

$$
\sigma^2(\tau) = \frac{1}{2(N - 1)} \sum_{k=1}^{N-1} \left( \bar{y}_{k+1} - \bar{y}_k \right)^2
$$

On a log-log plot, each type of noise has its own slope:

| Noise                                       | Slope of $$\sigma(\tau)$$ | Read at                                           |
| ------------------------------------------- | ------------------------- | ------------------------------------------------- |
| Angle or velocity random walk (white noise) | $$-1/2$$                  | $$\tau = 1$$ s                                    |
| Bias instability                            | $$0$$                     | The minimum, $$\sigma_{\text{min}} = 0.664 \, B$$ |
| Rate random walk                            | $$+1/2$$                  | $$\tau = 3$$ s                                    |

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/p1.png" title="Allan deviation, accelerometer" alt="Allan deviation, accelerometer" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/p2.png" title="Allan deviation with bias instability, accelerometer" alt="Allan deviation with bias instability, accelerometer" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/p3.png" title="Allan deviation, gyroscope" alt="Allan deviation, gyroscope" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Allan deviation of the accelerometer, the accelerometer with its bias instability marked, and the gyroscope.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/p4.png" title="Gyroscope readings over time" alt="Gyroscope readings over time" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/p5.png" title="Line fit over UTM data, moving and occluded" alt="Line fit over UTM data, moving and occluded" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Imu_and_gps/p6.png" title="UTM easting and northing, moving and occluded" alt="UTM easting and northing, moving and occluded" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the stationary gyroscope recording. Middle and right: GPS positions while moving in an occluded area.
</div>
