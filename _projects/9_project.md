---
layout: page
title: xArm controller with inverse kinematics
description: A Python controller for the Hiwonder xArm1S, with inverse kinematics, smooth trajectories and a simulation mode
img: assets/Projects/Xarm/circle_3d.png
tags: formatting math
importance: 7
category: work
anim: xarm
animations: true
---

<a href="https://github.com/kumar-abhina/Xarm-controller">GitHub</a>

## Overview

This Python package controls a 5-joint Hiwonder xArm1S. You give it a position in meters, and it finds the joint angles, plans a smooth motion and sends it to the servos. The same code runs in simulation or on the real arm:

```python
from xarm_controller import ArmController

arm = ArmController(mode="sim")
arm.move_to(x=0.15, y=0, z=0.1)
arm.gripper.close()
arm.follow_circular(center=[0.14, 0, 0.12], radius=0.04, plane="xy")
```

| Part               | What it does                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| Robot model        | Loads the URDF with Pinocchio, and computes forward kinematics and Jacobians                    |
| IK solver          | Finds joint angles for a target position                                                        |
| Trajectories       | Joint-space, straight-line, waypoint and circular motion at 50 Hz                               |
| Hardware interface | Simulated arm, or the real arm over a serial port or USB. Other arms can use the same interface |
| Visualization      | MeshCat view in the browser, also as a digital twin next to the real arm                        |

<div class="row justify-content-center">
  <div class="col-sm-8 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Xarm/circle_3d.png" title="Computed arm poses while following a circle" alt="Computed arm poses while following a circle" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Computed with the kinematics of the package, not a photo: arm poses while the end effector follows a circle with a 4 cm radius.
</div>

## Forward kinematics

Each joint $$i$$ adds a fixed offset from the URDF and a rotation by its angle $$q_i$$. Multiplying the transforms from the base to the tip gives the pose of the end effector:

$$
T(q) = \prod_{i=1}^{5} T_i^{\text{fixed}} \, \text{Rot}(a_i, q_i) \; T_{\text{ee}} = \begin{bmatrix} R(q) & p(q) \\ 0 & 1 \end{bmatrix}
$$

Here $$a_i$$ is the axis of joint $$i$$. The next section only uses the position $$p(q)$$.

## Inverse kinematics

The question is now the other way around: which $$q$$ puts the end effector at $$p_{\text{target}}$$? The solver starts from the current joint angles and improves them step by step. The error is:

$$
e = p_{\text{target}} - p(q)
$$

For a small change $$\Delta q$$, the position changes by $$J \Delta q$$, where $$J = \partial p / \partial q$$ is the $$3 \times 5$$ position Jacobian. Solving $$J \Delta q = e$$ directly is unstable near singularities, where a tiny motion of the tip would need a huge motion of the joints. Damped least squares also puts a price on large steps:

$$
\min_{\Delta q} \; \Vert J \Delta q - e \Vert^2 + \lambda^2 \Vert \Delta q \Vert^2
$$

Setting the gradient to zero gives:

$$
\left( J^T J + \lambda^2 I \right) \Delta q = J^T e
$$

With the identity $$(J^T J + \lambda^2 I)^{-1} J^T = J^T (J J^T + \lambda^2 I)^{-1}$$, only a $$3 \times 3$$ system has to be solved, instead of a $$5 \times 5$$ one:

$$
\Delta q = J^T \left( J J^T + \lambda^2 I \right)^{-1} e
$$

Each iteration takes half of that step and keeps the joints within their limits:

$$
q \leftarrow \text{clamp}\left( q + 0.5 \, \Delta q, \; q_{\text{min}}, \; q_{\text{max}} \right)
$$

The solver stops when the error is below 0.1 mm, or after 100 iterations. The damping is $$\lambda = 10^{-6}$$. Because of the half step, the error is roughly halved in every iteration once the solver is close, which shows as straight lines on the log scale below.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Xarm/ik_convergence.png" title="Position error over iterations of the IK solver" alt="Position error over iterations of the IK solver" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Xarm/circle_joints.png" title="Joint angles over one circle" alt="Joint angles over one circle" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the position error for three targets, starting from the home position. Each one converges in 13 or 14 iterations. Right: the joint angles for the circle. The elbow stops at its limit of 2 rad (115°) for part of it, and the other joints make up for it.
</div>

The target has 3 values and the arm has 5 joints, so many solutions exist. Starting from the current joint angles gives a solution close to the current pose. The orientation of the gripper is not controlled.

{% include animation.liquid scene="xarm" label="A 3D model of the arm moves its tip around a circle" %}

<div class="caption">
  The solver above, running in your browser on the joint offsets and limits of the package. The tip follows a circle with a radius of 4 cm. 3D model by David M. Klee, from <a href="https://github.com/dmklee/nuro-arm">nuro-arm</a>.
</div>

## Smooth trajectories

Jumping from one position to the next would jerk the arm. Every motion therefore uses a time scaling $$s(\tau)$$ that goes from 0 to 1, with $$\tau = t / T$$ and $$T$$ the duration:

$$
x(t) = x_{\text{start}} + s(\tau) \left( x_{\text{end}} - x_{\text{start}} \right)
$$

The arm should start and stop at rest, with no jump in acceleration. That gives six conditions:

$$
s(0) = 0, \quad s(1) = 1, \quad s'(0) = s'(1) = 0, \quad s''(0) = s''(1) = 0
$$

Six conditions need a polynomial with six coefficients, $$s = \sum_{k=0}^{5} a_k \tau^k$$. The conditions at $$\tau = 0$$ give $$a_0 = a_1 = a_2 = 0$$. The conditions at $$\tau = 1$$ leave:

$$
\begin{aligned}
a_3 + a_4 + a_5 &= 1 \\
3a_3 + 4a_4 + 5a_5 &= 0 \\
6a_3 + 12a_4 + 20a_5 &= 0
\end{aligned}
$$

The solution is $$a_3 = 10$$, $$a_4 = -15$$ and $$a_5 = 6$$, so:

$$
s(\tau) = 10\tau^3 - 15\tau^4 + 6\tau^5
$$

- **Straight lines** apply this to the position of the end effector and solve the inverse kinematics every 0.02 s.
- **Waypoints** chain straight lines. By default each segment is planned for 0.1 m/s and takes at least 0.5 s.
- **Circles** place 50 points at equal angles: $$p_i = c + \rho \, (\cos\varphi_i, \sin\varphi_i, 0)$$ for the xy plane. They run at constant speed, without the smooth start and stop.

## On the real arm

The package finds the serial port, reads the battery voltage and can switch the servos off so that the arm can be moved by hand. With `sim_twin=True`, the browser view follows the commands sent to the real arm. The repository has examples for basic motion, trajectories, pick and place, and interactive control.
