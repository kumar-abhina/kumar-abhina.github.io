---
layout: page
title: Pose estimation with an Extended Kalman Filter
description: Fusing GPS, IMU and wheel speed to track a car through a 462-second GPS outage
img: assets/Projects/Kalman_filter/EKF.png
tags: formatting math
importance: 2
category: work
anim: kalman
featured: 1
animations: true
---

<a href="https://github.com/kumar-abhina/Pose-Estimation-using-Kalman-Filters">GitHub</a>

## Overview

This project estimates where a car is, which way it points and how fast it drives. An Extended Kalman Filter (EKF) combines three sensors:

- **IMU** (about 200 Hz): yaw rate and forward acceleration, used to predict the motion.
- **GPS** (about 10 Hz): position, used to correct the drift of the prediction.
- **Wheel speed** (50 Hz): keeps the speed right when GPS is missing, and shows when a GPS fix can't be true.

The data is a 51-minute recording of a real drive. GPS is missing for 22% of the time after the first fix, including one gap of 462 seconds.

<div class="row justify-content-center">
  <div class="col-sm-9 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Kalman_filter/EKF.png" title="EKF trajectory, GPS fixes and reference" alt="EKF trajectory, GPS fixes and reference" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The EKF (red), the GPS fixes (green) and the car's own GPS (yellow), which serves as the reference.
</div>

{% include animation.liquid scene="kalman" label="Replay of the drive on a map: the position estimated with wheel speed stays on the road, and the one without it leaves the map in the long GPS outage" legend="blue:EKF with wheel speed|orange:EKF without wheel speed|green:GPS fixes|ink:Rejected fixes, marked with a cross" %}

<div class="caption">
  The recorded drive, replayed from the output of the filter at one position per second. The circle is one standard deviation of the position. The 462 seconds without GPS play more slowly than the rest.
</div>

## Results

The same recording, with and without wheel speed:

|                                                          | GPS + IMU          | GPS + IMU + wheel speed |
| -------------------------------------------------------- | ------------------ | ----------------------- |
| Estimated speed range                                    | -17.7 to 175.0 m/s | -0.1 to 20.7 m/s        |
| Distance to the first good fix after the 462 s gap       | 1,277 m            | 151 m                   |
| Median distance to the car's own GPS, with GPS available | 3.80 m             | 3.57 m                  |

Wheel speed matters most when GPS is missing. Without it, small errors in the acceleration add up until the speed is impossible. With it, the filter was 151 m off after driving about 2.8 km without GPS.

The car's own GPS is a second receiver with errors of its own, not ground truth. The small difference in the last row therefore doesn't show that one version is more accurate.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Kalman_filter/EKF_analysis_4_wheel_speed.png" title="The same drive with and without wheel speed" alt="The same drive with and without wheel speed" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The same drive with wheel speed (red) and without it (blue). In the long outage, the version without it climbs to 175 m/s and leaves the map.
</div>

## State and motion model

The filter tracks six values: east and north position, yaw, forward velocity, and the biases of the gyroscope and accelerometer.

$$
x = \begin{bmatrix} E & N & \theta & v & b_g & b_a \end{bmatrix}^T
$$

The biases are part of the state, so the filter keeps estimating them during the drive. The inputs are the yaw rate $$\omega$$ and the forward acceleration $$a$$ from the IMU. Between two IMU samples:

$$
\begin{aligned}
E_{k+1} &= E_k + v_k \cos(\theta_k) \, \Delta t \\
N_{k+1} &= N_k + v_k \sin(\theta_k) \, \Delta t \\
\theta_{k+1} &= \theta_k + (\omega - b_g) \, \Delta t \\
v_{k+1} &= v_k + (a - b_a) \, \Delta t
\end{aligned}
$$

### Linearization

The Kalman filter needs a linear model, but $$\cos\theta$$ and $$\sin\theta$$ are not linear. The EKF therefore uses the first-order Taylor expansion around the current estimate $$\hat{x}$$:

$$
f(x) \approx f(\hat{x}) + F \, (x - \hat{x}), \qquad F = \left. \frac{\partial f}{\partial x} \right\vert_{\hat{x}}
$$

Differentiating each row of the motion model by each state gives:

$$
F = \begin{bmatrix}
1 & 0 & -v \sin(\theta) \Delta t & \cos(\theta) \Delta t & 0 & 0 \\
0 & 1 & v \cos(\theta) \Delta t & \sin(\theta) \Delta t & 0 & 0 \\
0 & 0 & 1 & 0 & -\Delta t & 0 \\
0 & 0 & 0 & 1 & 0 & -\Delta t \\
0 & 0 & 0 & 0 & 1 & 0 \\
0 & 0 & 0 & 0 & 0 & 1
\end{bmatrix}
$$

The third column shows why yaw errors are so harmful: their effect on the position grows with the speed $$v$$.

## Prediction and correction

**Prediction.** The estimate moves with the motion model. Its covariance $$P$$ is carried along by $$F$$ and grows by the process noise $$Q$$:

$$
\hat{x} \leftarrow f(\hat{x}, \omega, a), \qquad P \leftarrow F P F^T + Q \, \Delta t
$$

**Correction.** A measurement $$z$$ is compared with what the filter expected. The difference is the residual $$y$$, and $$S$$ is its covariance:

$$
y = z - H \hat{x}, \qquad S = H P H^T + R
$$

The Kalman gain $$K$$ is chosen to make the uncertainty after the correction, $$\operatorname{tr}(P)$$, as small as possible. For any gain, the corrected covariance is:

$$
P^+ = (I - K H) \, P \, (I - K H)^T + K R K^T
$$

Setting the derivative of its trace to zero gives the gain:

$$
\frac{\partial \operatorname{tr}(P^+)}{\partial K} = -2 P H^T + 2 K S = 0 \quad \Rightarrow \quad K = P H^T S^{-1}
$$

$$
\hat{x} \leftarrow \hat{x} + K y
$$

The formula for $$P^+$$ is the Joseph form. The code uses it as it is, because it keeps $$P$$ symmetric.

## Measurements

Each measurement reads part of the state directly:

| Measurement        | Reads    | When                                      | Standard deviation                    |
| ------------------ | -------- | ----------------------------------------- | ------------------------------------- |
| GPS position       | $$E, N$$ | At every fix that passes the checks below | 2.0 m per axis                        |
| Wheel speed        | $$v$$    | Every 20 IMU samples (about 0.1 s)        | $$\sqrt{0.1^2 + (0.015 \, v)^2}$$ m/s |
| Zero velocity      | $$v$$    | Every 20 IMU samples while standing still | 0.05 m/s                              |
| Gyro at standstill | $$b_g$$  | Together with zero velocity               | 0.005 rad/s                           |

For GPS, the observation matrix picks the first two states:

$$
H = \begin{bmatrix} 1 & 0 & 0 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 & 0 & 0 \end{bmatrix}
$$

While the car stands still, its velocity is known to be zero, and any yaw rate that the gyroscope still shows is its bias. The filter uses every stop to correct both.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Kalman_filter/EKF_analysis_1.png" title="Trajectory, position, yaw, velocity and biases" alt="Trajectory, position, yaw, velocity and biases" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Kalman_filter/EKF_analysis_2_IMU.png" title="IMU signals before and after removing the biases" alt="IMU signals before and after removing the biases" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: trajectory, position, yaw, velocity and estimated biases, with GPS outages shaded. Dead reckoning (black) has no GPS and drifts. Right: the IMU signals, raw and with the biases removed.
</div>

## Rejecting false GPS fixes

GPS can be wrong by a lot. At one point in this recording it comes back about 700 m from the car. A fix has to pass two checks:

1. **Can the car have got there?** The fix may be no further from the filter's position at the last accepted fix than the distance the wheels rolled since then, plus 10.5 m for GPS noise.
2. **Does it fit the prediction?** The squared Mahalanobis distance measures the residual relative to its expected size. If the filter is right, it follows a chi-square distribution with two degrees of freedom, and 99.9% of the fixes satisfy:

$$
y^T S^{-1} y \leq 13.8
$$

A fix that fails either check is ignored. In this recording, 719 of 21,871 fixes are rejected. If the filter itself were wrong, it must not reject GPS forever, so it accepts GPS again when the rejected fixes move the same way as its own track while the wheels roll 100 m. This recording never needs that.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Kalman_filter/EKF_analysis_5_gps_fixes.png" title="Used and rejected GPS fixes" alt="Used and rejected GPS fixes" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The fixes that the filter used (green) and rejected (purple). Right: the largest false jump, where the filter stays on the road.
</div>

## Errors and uncertainty

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Kalman_filter/EKF_analysis_3_errors.png" title="Distance to the car's own GPS over time" alt="Distance to the car's own GPS over time" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Distance to the car's own GPS on a log scale. The error grows during the outages and drops again once GPS returns.
</div>

<div class="row justify-content-center">
  <div class="col-sm-9 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Kalman_filter/EKF_analysis_6_uncertainty.png" title="Uncertainty of the filter and distance to the reference" alt="Uncertainty of the filter and distance to the reference" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The filter's own estimate of its position error (blue) and the distance to the car's own GPS (red).
</div>

## Limitations

- **Long outages still drift.** In the 462 s outage the error grew to about 5% of the distance driven.
- **One drive only.** The results may not hold for other roads or cars.
- **The filter is too confident outside the long outage.** With GPS available it typically claims an error of 0.45 m, but the car's own GPS is about 3.6 m away. Part of that is the error of the reference.
- **No ground truth.** This data can't show that the filter is better than GPS when GPS is good.
- **Wheel speed has no sign.** Reversing counts as driving forward, which here only affects 12.5 m of parking.

## References

- Thrun, S., Burgard, W., & Fox, D. (2005). _Probabilistic Robotics_. MIT Press.
- Welch, G., & Bishop, G. (1995). _An Introduction to the Kalman Filter_. UNC Chapel Hill.
