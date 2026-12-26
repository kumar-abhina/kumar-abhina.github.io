---
layout: page
title: Hybrid A* path planning for car-like robots
description: A path planner that respects the turning radius of a car, with forward and reverse motion
img: assets/Projects/Hybrid_astar/result.png
tags: formatting math
importance: 8
category: work
anim: hybrid
featured: 3
animations: true
---

<a href="https://github.com/kumar-abhina/Motion_planning_hybrid-Astar">GitHub</a>

## Why not regular A\*?

Regular A\* searches a grid and returns paths with sharp corners. A car can't follow them, for three reasons:

- It has a minimum turning radius.
- It can't move sideways.
- Its heading matters, not only its position.

Hybrid A\* solves this by searching over continuous poses $$(x, y, \theta)$$. Each step simulates how the car really moves, so every path it finds can be driven. The grid is only used to answer one question: "have I been here before?"

<div class="row justify-content-center">
  <div class="col-sm-8 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/Hybrid_astar/result.png" title="Hybrid A* path with the footprint of the car" alt="Hybrid A* path with the footprint of the car" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  A path from the green start pose to the red goal pose. The outlines are the car along the way. It backs up at the start and maneuvers at the end to reach the goal facing up.
</div>

## Motion model

The car is a kinematic bicycle with wheelbase $$L$$, steering angle $$\delta$$ and its reference point on the rear axle. Per meter driven $$s$$:

$$
\frac{dx}{ds} = \cos\theta, \qquad \frac{dy}{ds} = \sin\theta, \qquad \frac{d\theta}{ds} = \frac{\tan\delta}{L}
$$

With a constant steering angle, the heading changes at a constant rate, so the car follows a circle with radius:

$$
R = \frac{L}{\tan\delta}
$$

Integrating over a step of length $$d$$, the heading changes by $$\beta = d / R$$ and the new pose is exact, with no small-step approximation:

$$
\begin{aligned}
x' &= x + \int_0^d \cos\left(\theta + \tfrac{s}{R}\right) ds = x + R \left( \sin(\theta + \beta) - \sin\theta \right) \\
y' &= y + \int_0^d \sin\left(\theta + \tfrac{s}{R}\right) ds = y + R \left( \cos\theta - \cos(\theta + \beta) \right) \\
\theta' &= \theta + \beta
\end{aligned}
$$

When $$\delta \approx 0$$, $$R$$ goes to infinity and the car simply drives straight: $$x' = x + d\cos\theta$$ and $$y' = y + d\sin\theta$$. A negative $$d$$ is reversing.

The car in this project is 4.0 m long and 1.8 m wide with $$L = 2.5$$ m and a maximum steering angle of 0.5 rad, so its minimum turning radius is:

$$
R_{\text{min}} = \frac{2.5}{\tan(0.5)} \approx 4.6 \text{ m}
$$

## Search

1. Start with the car at its initial pose.
2. Take the open pose with the lowest $$f = g + h$$: the cost so far plus the estimated cost to the goal.
3. Stop if it is within 0.8 m and 0.15 rad of the goal.
4. Otherwise, simulate 1.5 m of motion for 5 steering angles, forward and in reverse. That gives 10 new poses.
5. Drop the poses where the car leaves the map or touches an obstacle.
6. Put each remaining pose in a bucket of 0.5 m by 0.5 m by 5°. Keep it only if it is the cheapest way into that bucket so far.
7. Repeat until the goal is reached, or stop after 30,000 iterations.

### Cost

Each step of length $$d$$ costs:

$$
\Delta g = d \cdot c_{\text{dir}} + 0.3 \, \vert \delta \vert + c_{\text{switch}}
$$

| Term                                                                     | Effect                  |
| ------------------------------------------------------------------------ | ----------------------- |
| $$c_{\text{dir}} = 1$$ forward, $$1.5$$ in reverse                       | Prefers driving forward |
| $$0.3 \, \vert \delta \vert$$                                            | Prefers gentle curves   |
| $$c_{\text{switch}} = 0.5$$ when steering changes between left and right | Avoids zigzags          |

### Heuristic

The heuristic is the larger of two estimates, because each one sees something the other misses:

$$
h = \max\left( h_{\text{obs}}, \; h_{\text{turn}} \right)
$$

- $$h_{\text{obs}}$$ is the shortest distance to the goal around the obstacles. Dijkstra's algorithm runs once from the goal over a 0.2 m grid with 8 neighbors per cell, and the result is looked up during the search. It ignores how a car turns.
- $$h_{\text{turn}}$$ ignores the obstacles, but adds the turning the car still has to do. Here $$\gamma$$ is the direction to the goal, and the angle differences are wrapped to $$[0, \pi]$$:

$$
h_{\text{turn}} = \sqrt{\Delta x^2 + \Delta y^2} + \tfrac{1}{2} R_{\text{min}} \left( \vert \theta - \gamma \vert + \vert \theta_{\text{goal}} - \gamma \vert \right)
$$

These estimates can be higher than the true cost, so the path is not guaranteed to be the shortest one. In return, the search is guided toward the goal.

### Collision check

The four corners of the car are computed from its pose, and five points along each edge are looked up in the occupancy grid. If one of them is occupied or outside the map, the pose is rejected.

{% include animation.liquid scene="hybrid" label="The planner searches through a map with four obstacles, finds a path, and the car drives along it" legend="blue:Arcs the planner tried|orange:Path|ink:Car outline" %}

<div class="caption">
  The real search of this planner on its example map, in the order in which it expanded the nodes. The car then drives the path it found, including the short reverse moves at the start and near the goal.
</div>

## Result

The example is a 30 m by 25 m map with four obstacles. The car goes from $$(3, 3)$$ facing right to $$(25, 20)$$ facing up. The planner finds a path of 27 poses and 38.9 m, including reversing where the car needs room to turn.

## Reference

Dolgov, D., Thrun, S., Montemerlo, M., & Diebel, J. (2008). _Practical Search Techniques in Path Planning for Autonomous Driving_.
