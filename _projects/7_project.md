---
layout: page
title: Manipulation Stack and Robot Learning for the Unitree G1
description: A custom Python control stack for the Unitree G1 robot, with an inverse kinematics solver, controller and motion planner
img: assets/Projects/Unitree_G1/thumbnail.gif
tags: formatting math
importance: 5
category: work
clip: G1
featured: 2
---

## Unitree G1 Humanoid Arm — Building a Full-Stack Manipulation Pipeline in Python

After validating ideas on the Panda arm, I shifted focus to the **Unitree G1**, a 7-DOF humanoid manipulator.  
My goal: write everything—from inverse kinematics to joint-level control—in pure Python on top of Unitree’s DDS-based SDK, then push cycle‐times low enough for reactive tasks like placing Lego bricks.

<a href="https://github.com/kumar-abhina/Unitree_G1_dev">GitHub</a>

The first part of this page describes the arm control in the GitHub repository. The [motion planning stack](#motion-planning-stack) after it is not part of the public code.

## In the lab

{% include video.liquid path="assets/Projects/Unitree_G1/g1_corridor.mp4" title="The G1 walks around chairs in a corridor" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">
  The G1 walks around chairs in a corridor, with a laptop connected by cable.
</div>

<div class="row justify-content-center">
  <div class="col-sm-4 mt-3">
    {% include figure.liquid path="assets/Projects/Unitree_G1/g1_portrait.jpg" title="With the G1" alt="Standing next to the Unitree G1 in the lab" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm-4 mt-3">
    {% include video.liquid path="assets/Projects/Unitree_G1/g1_dance.mp4" title="The G1 dances" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}
  </div>
  <div class="col-sm-4 mt-3">
    {% include video.liquid path="assets/Projects/Unitree_G1/robot_dog.mp4" title="A four-legged robot in the same lab" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}
  </div>
</div>
<div class="caption">
  With the G1, the G1 dancing (at about twice the real speed), and a four-legged robot in the same lab.
</div>

{% include figure.liquid path="assets/Projects/Unitree_G1/graduation.jpg" title="Graduation photo with the G1" alt="Graduation photo of five people with the Unitree G1 and two four-legged robots" class="img-fluid rounded z-depth-1" zoomable=true caption="My graduation photo, with the G1 and two four-legged robots." %}

## Arm control in the repository

The code moves both arms of the G1 to a target pose while the robot's own controller keeps it balanced. It builds on Unitree's open-source [xr_teleoperate](https://github.com/unitreerobotics/xr_teleoperate) and [unitree_sdk2_python](https://github.com/unitreerobotics/unitree_sdk2_python).

### Inverse kinematics as an optimization

The two arms have 7 joints each. The legs, waist and fingers are locked in the model, so the solver finds the 14 arm joints $$q$$ at once. Each wrist $$i$$ has a position $$p_i(q)$$ and a rotation $$R_i(q)$$, and a target $$(p_i^*, R_i^*)$$. The errors are:

$$
e_{p,i} = p_i(q) - p_i^*, \qquad e_{R,i} = \log\left( R_i(q) \, R_i^{*T} \right)^\vee
$$

The logarithm turns the rotation that is still missing into a vector: its direction is the axis, and its length is the angle. The solver then minimizes four terms within the joint limits:

$$
\begin{aligned}
\min_q \quad & 50 \sum_i \Vert e_{p,i} \Vert^2 + \sum_i \Vert e_{R,i} \Vert^2 + 0.02 \, \Vert q \Vert^2 + 0.1 \, \Vert q - q_{\text{last}} \Vert^2 \\
\text{s.t.} \quad & q_{\text{min}} \leq q \leq q_{\text{max}}
\end{aligned}
$$

| Term                                              | Purpose                                                   |
| ------------------------------------------------- | --------------------------------------------------------- |
| $$\Vert e_p \Vert^2$$, weight 50                  | Reach the position                                        |
| $$\Vert e_R \Vert^2$$, weight 1                   | Reach the orientation                                     |
| $$\Vert q \Vert^2$$, weight 0.02                  | Stay near the neutral pose, which settles the extra joint |
| $$\Vert q - q_{\text{last}} \Vert^2$$, weight 0.1 | Avoid jumps between solutions                             |

Pinocchio and CasADi build the kinematics as symbolic expressions, so the derivatives are exact. IPOPT solves the problem, starting from the current joint angles. A weighted moving average over the last four solutions (0.4, 0.3, 0.2, 0.1) smooths the result.

### Smooth motion in Cartesian space

To move the hands from pose 0 to pose 1, the commander interpolates $$N$$ small steps of at most 7 mm with a cosine profile, which starts and stops gently:

$$
s_k = \frac{1}{2} \left( 1 - \cos\frac{\pi k}{N - 1} \right), \qquad p_k = (1 - s_k) \, p_0 + s_k \, p_1
$$

Rotations are interpolated on the sphere of unit quaternions (slerp), with $$\Omega$$ the angle between $$\mathbf{q}_0$$ and $$\mathbf{q}_1$$:

$$
\mathbf{q}_k = \frac{\sin\left( (1 - s_k) \, \Omega \right)}{\sin \Omega} \, \mathbf{q}_0 + \frac{\sin\left( s_k \, \Omega \right)}{\sin \Omega} \, \mathbf{q}_1
$$

Each step is solved with the inverse kinematics. If any joint would move by more than 3° in one step, the whole step is scaled down.

### Joint control

A thread sends the commands to the arms at 250 Hz over Unitree's DDS interface. Each motor follows its target with a PD controller plus a feed-forward torque:

$$
\tau = K_p \, (q^* - q) + K_d \, (\dot{q}^* - \dot{q}) + \tau_{\text{ff}}, \qquad \tau_{\text{ff}} = \text{RNEA}(q^*, 0, 0) = g(q^*)
$$

The recursive Newton-Euler algorithm (RNEA) with zero velocity and acceleration leaves only the gravity torque $$g(q)$$, so the arms do not sag under their own weight. The gains are $$K_p = 80$$, $$K_d = 3$$ for the shoulders and elbows, and $$K_p = 40$$, $$K_d = 1.5$$ for the wrists. The arm command fades in when the program starts and out when it ends, so control is handed over without a jump.

### Reaching for a tag

One demo detects an AprilTag in the camera image and holds the hand 5 cm above it. The four corners of the tag are known in 3D, so OpenCV's `solvePnP` finds the pose of the tag relative to the camera, which becomes the target for the inverse kinematics.

### Mapping with LiDAR

The repository also streams the RealSense camera and the Livox Mid-360 LiDAR to a viewer. Mapping uses [KISS-ICP](https://github.com/PRBonn/kiss-icp), which finds the motion $$T$$ that best lines up a new scan with the map. Each point $$s_i$$ is paired with its closest map point $$m_i$$, and the two steps repeat until $$T$$ stops changing:

$$
T^* = \arg\min_T \sum_i \rho\left( \Vert T s_i - m_i \Vert \right)
$$

The robust function $$\rho$$ limits the effect of wrong pairs, such as people walking by.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Unitree_G1/geoff_stack.png" title="Viewer with camera, depth, occupancy grid and LiDAR map" alt="Viewer with camera, depth, occupancy grid and LiDAR map" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Unitree_G1/lidar_odom.png" title="LiDAR odometry" alt="LiDAR odometry" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Left: the viewer in the repository, with the camera, depth image, occupancy grid and LiDAR map. Right: LiDAR odometry.
</div>

## Motion planning stack

### 1. Inverse Kinematics (7-DOF) with Pinocchio + CasADi

The G1’s extra elbow joint gives useful redundancy but complicates IK. I:

1. **Modelled the arm in Pinocchio** to obtain fast analytical Jacobians and geometry trees.
2. Formulated IK as a **non-linear least-squares** problem in CasADi:

   $$
   \min_{\boldsymbol{q}} \; \|\, f(\boldsymbol{q}) - \mathbf{x}_{\text{goal}} \|_2^2
   $$

   subject to joint limits, self-collision inequality constraints, and a **null-space regularizer** that biases solutions toward comfort poses.

3. Solved with **Levenberg–Marquardt** (damped Newton) plus an adaptive λ that shrinks when the solver is near convergence.
4. Achieved **< 2 ms** median runtime for typical end-effector targets, fast enough to call IK inside the planner loop.

### 2. Sampling-Based Motion Planner

I implemented an **RRT-Connect-style planner** that calls the IK solver at each expansion:

- **Tree node:** Cartesian pose → joint solution (from IK) → collision check (`pinocchio.geometry`).
- **Extension metric:** combined translational, rotational, and joint-space distance with tunable weights.
- **Early shortcutting:** a first-pass smoothing that removes way-points already linearly reachable in collision-free space.
- **Planning rate:** ≈ 60 Hz on a single core, yielding 100–300 way-points for a 0.5 m reach maneuver.

### 3. Trajectory Generation & Optimization

Raw way-points are fed into a two-step pipeline:

1. **Cubic-Spline Interpolator** — produces joint trajectories with continuous velocity/acceleration.
2. **Time-Optimal Parameterization (TOPP)** — scales the spline to respect joint velocity $$\dot q_{\max}$$ and acceleration $$\ddot q_{\max}$$ limits.
   - Added an **energy-minimizing mode** that lengthens segments with low torques to reduce heat during long horizon tasks.

Result: trajectories that track within 0.1 rad/s and 0.3 rad/s² of hardware limits while staying smooth.

### 4. Real-Time Controller

- **Joint-space PID at 1 kHz**, gravity terms computed from the Pinocchio model and refreshed every control tick.
- **Trajectory blending:** a quintic blend window that lets new splines splice into the active motion without abrupt torque jumps.
- **Safety layer:** soft-torque limit, velocity clamping, and an _instant hold_ mode triggered by a watchdog if no new command is heard within 50 ms.

### Dual-Arm Policy Training with LeRobot

I’m also training an action policy for the dual-arm Unitree G1 using the LeRobot pipeline: synchronized camera streams feed a vision encoder, joint states and gripper signals form the proprioceptive branch, and the policy is optimized with behavior cloning plus action smoothing to keep impedance-friendly torques. I gathered demonstrations with a teleoperation pipeline and trained both ACT and diffusion policies for everyday tasks—toast bread, block stacking, snack picking, and similar manipulation—while using domain randomization on lighting and hand-held objects so the network transfers from staged demos to real assembly motions without brittle heuristics.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
      {% include video.liquid path="assets/Projects/Unitree_G1/Motion Planner.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true %}
  </div>
</div>

### 5. System Integration

| Aspect               | Value                                             |
| -------------------- | ------------------------------------------------- |
| Programming language | Python 3.12                                       |
| SDK transport        | Unitree DDS (ROS-agnostic)                        |
| End-to-end latency   | **≈ 4 ms** (planner→controller→actuator→feedback) |
| Simulation twin      | MuJoCo 3 + identical Python stack                 |

<div class="row justify-content-center">
  <div class="col-sm-6 mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/Unitree_G1/V2.mp4" title="Planner Roll-out" class="img-fluid rounded z-depth-1" controls=true %}
  </div>
</div>

<div class="row justify-content-center">
  <div class="col-sm-5 mt-3 mt-md-0">
      {% include video.liquid path="assets/Projects/Unitree_G1/G1_dex_ACT_policy.mp4" title="Multi-step Pick" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true %}
  </div>    
</div>

### Current Achievements

- **Sub-millimetre accuracy** in peg-in-hole and pick-and-place trials.
- **35 % faster cycle-time** than Unitree’s stock planner by avoiding blocking IK calls.
- Modular architecture—IK, planner, generator, and controller can be swapped or tuned independently.

### Next Milestone — Autonomous Lego Stacking

> **Vision:** use the stack to pick identical Lego bricks and place them precisely atop one another until a tower forms.

Planned steps:

1. **RGB-D Perception:** point-cloud segmentation to localize the top brick surface.
2. **Grasp Planning:** sampling antipodal grips with friction cones checked in real time.
3. **Visual Servoing:** fine motion within 2 cm using end-effector camera feedback.
4. **Adaptive Compliance:** impedance control overlay to absorb tiny alignment errors while stacking.

Completion of this task will demonstrate dexterous, repeatable assembly using a fully Pythonic control stack on a commercial humanoid platform.
