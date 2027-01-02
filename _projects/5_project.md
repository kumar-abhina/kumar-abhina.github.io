---
layout: page
title: Robots That Learn Tasks by Trying
description: A Panda arm and a robot hand trained with DDPG, SAC and PPO, then tested in a second physics engine
img: assets/Projects/Panda_arm_RL/DDPG_episodes/5.gif
tags: formatting math
importance: 5
category: work
clip: panda
toc:
  sidebar: left
---

A Franka Panda arm learns to reach, push and pick up a cube, and a robot hand learns to turn a cube in its fingers. Nobody shows them how. They try, fail and improve. I compared three algorithms (DDPG, SAC and PPO), written from scratch in PyTorch, in 29 training runs on my laptop. Then I tested the trained arms in a physics engine they had never seen.

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/pick_two_engines.mp4" title="Pick and place in PyBullet and MuJoCo" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Pick and place with DDPG. Left: PyBullet, where the arm was trained. Right: MuJoCo, without any retraining. The yellow mark is the goal.</div>

## Results

Every number is the share of 64 fixed tests that **end** at the goal. These starts and goals never appear in training.

| Task                                   | DDPG       | SAC        | PPO        | PPO, guided |
| -------------------------------------- | ---------- | ---------- | ---------- | ----------- |
| Reach a point                          | 100%, 100% | 100%, 100% | 100%, 100% |             |
| Push a cube                            | 100%, 100% | 100%, 100% | 8%, 8%     | 27%, 12%    |
| Pick and place                         | 45%        | 41%        |            | 2%          |
| Pick and place, with help at the start | **100%**   | **98%**    |            | 2%          |
| Turn a cube in a robot hand            |            | **98%**    |            |             |
| Slide a puck out of reach              | 8%         | 0%         |            |             |
| Flip a cube                            |            | 2%         |            |             |
| Stack two cubes                        |            | 0%         |            |             |

Two numbers mean two separate runs. An empty cell was not trained. With one or two runs each, small differences mean little.

{% include figure.liquid path="assets/Projects/Panda_arm_RL/tasks/curves.png" alt="Success during training for all seven tasks" class="img-fluid rounded z-depth-1" zoomable=true caption="Success while learning. Thin lines are single runs, thick lines their average." %}

## Every task on video

Each video shows the same attempts at four moments of training, from the first move on the left to the finished policy on the right. A green frame means the robot is at the goal.

### Reach

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/reach_growth.mp4" title="Reach at four moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Move the gripper to the yellow mark. DDPG, 100%. Solved after about 10,000 moves.</div>

### Push

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/push_growth.mp4" title="Push at four moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Push the cube to the yellow mark with closed fingers. DDPG, 100%.</div>

### Pick and place

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/pick_growth.mp4" title="Pick and place at four moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Lift the cube to a mark on the table or in the air. DDPG with the new start, 100%.</div>

### Robot hand

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/hand_growth.mp4" title="Robot hand at four moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Turn the cube until it matches the one on the right. SAC, 98%.</div>

### Slide (not solved)

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/slide_growth.mp4" title="Slide (not solved) at four moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Hit the puck so that it stops at a mark out of reach. DDPG, 8%.</div>

### Flip (not solved)

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/flip_growth.mp4" title="Flip (not solved) at four moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Turn the cube to a given orientation. SAC, 2%.</div>

### Stack (not solved)

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/stack_growth.mp4" title="Stack (not solved) at four moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Put the green cube on the blue one, at the marked place. SAC, 0%. At the end the arm does not move the cubes at all.</div>

## How they learn

The arm only hears "reached" or "not reached": the reward is 0 at the goal and -1 everywhere else. A random arm almost never gets there, so there is nothing to learn from. **Hindsight experience replay** solves this. If the cube ended in the wrong place, the attempt still shows how to bring it to _that_ place. So 80% of the training samples get a new goal $$g'$$, a place the cube reached later in the same attempt:

$$
r(s_{t+1}, g') = \begin{cases} 0 & \text{if } \lVert p_{t+1} - g' \rVert \le 5 \text{ cm} \\ -1 & \text{otherwise} \end{cases}
$$

**An example:** the goal is 20 cm to the left, but the arm pushes the cube 10 cm to the right. With the real goal, all 50 moves get -1. With the place 10 cm to the right as the goal, the same attempt is a success. Without hindsight, SAC stayed at 8% in both push runs. With it, both runs reached 100%.

### DDPG: one best action

The actor network $$\mu(s\vert \theta^\mu)$$ picks an action, and the critic network $$Q(s, a\vert \theta^Q)$$ judges it.

- **Critic Update:**  
  The loss function for the critic is defined as:

  $$
  L(\theta^Q) = \frac{1}{N} \sum_{i=1}^N \left( Q(s_i, a_i|\theta^Q) - y_i \right)^2,
  $$

  where the target $$y_i$$ is computed by:

  $$
  y_i = r_i + \gamma \, Q'\left(s_{i+1}, \mu'\left(s_{i+1}|\theta^{\mu'}\right)\Big|\theta^{Q'}\right).
  $$

- **Actor Update:**  
  The policy parameters are updated using the gradient:

  $$
  \nabla_{\theta^\mu} J \approx \frac{1}{N} \sum_{i=1}^N \nabla_a Q(s, a|\theta^Q)\Big|_{a=\mu(s_i)} \nabla_{\theta^\mu}\mu(s_i|\theta^\mu).
  $$

### SAC: good actions, but stay curious

SAC learns a distribution of actions. It is also rewarded for keeping its choices open (high entropy), so it keeps exploring:

$$
y = r + \gamma \left( \min_{i=1,2} Q'_i(s', a') - \alpha \log \pi(a' \mid s') \right), \qquad a' \sim \pi(\cdot \mid s')
$$

Two critics are used and the more pessimistic one counts, because a single critic tends to overestimate. The weight $$\alpha$$ of the curiosity adjusts itself.

### PPO: small, careful steps

PPO is known for its reliability and ease of implementation. It improves upon previous policy gradient methods by using a clipped surrogate objective, which ensures that policy updates do not deviate excessively from the previous policy. The key idea is to maintain stability during training. The PPO objective is formulated as:

$$
L^{CLIP}(\theta) = \hat{\mathbb{E}}_t \left[ \min\Big( r_t(\theta)\hat{A}_t, \; \text{clip}\Big(r_t(\theta), 1-\epsilon, 1+\epsilon\Big)\hat{A}_t \Big) \right]
$$

where:

- $$r_t(\theta) = \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\text{old}}}(a_t \mid s_t)}$$ is the probability ratio between the new and old policies.
- $$\hat{A}_t$$ is the estimated advantage at time $$t$$.
- $$\epsilon$$ is a hyperparameter that controls the clip range.

PPO cannot reuse old attempts, so hindsight does not work for it. It gets an easier reward instead, the distance to the goal. In push that was still not enough: it never learned to touch the cube. The guided version is also rewarded for a gripper close to the cube, which helped a little. The comparison with PPO is therefore not between equal rewards.

## Learning to lift

After 1.5 million moves, the first pick and place runs solved most goals on the table and **none** of the 29 goals in the air. They had found a shortcut, pushing the cube, and never discovered that it can be lifted.

The fix: half of the training attempts start with the cube already between the fingers, at a random height. The tests still start with the cube on the table. Everything else stayed the same, including the random seed.

| Goals                     | DDPG before | DDPG after | SAC before | SAC after |
| ------------------------- | ----------- | ---------- | ---------- | --------- |
| On or near the table (35) | 29          | 35         | 26         | 34        |
| In the air (29)           | 0           | **29**     | 0          | **29**    |

{% include figure.liquid path="assets/Projects/Panda_arm_RL/tasks/pick_paths.png" alt="Paths of the cube during training" class="img-fluid rounded z-depth-1" zoomable=true caption="The way of the cube in all 64 tests, from above and from the side. Green: ended at the goal." %}

{% include figure.liquid path="assets/Projects/Panda_arm_RL/tasks/pick_training.png" alt="Measurements during the training of pick and place" class="img-fluid rounded z-depth-1" zoomable=true caption="The inside of this run. Third chart: at first the critic is far too optimistic, later its expectation matches the reward it really gets." %}

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/pick_mind.mp4" title="Actions and expectations during pick and place" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">What the arm does and what it expects, move by move.</div>

## A robot hand turns a cube

The Shadow Hand has 20 controls, and it has to turn the cube to a given angle without dropping it. SAC with hindsight needed about 1 million of its 2 million moves to become reliable, and ended at 98%. This is one run.

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/hand_mind.mp4" title="Actions and expectations of the robot hand" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">All 20 joint commands, the expected reward and the true distance to the goal.</div>

## Does it work in another physics engine?

A policy can learn the quirks of its simulator instead of the task. To test this, I rebuilt the arm, table and cube in MuJoCo from the same robot file, with the same masses, friction and motor limits, and ran the policies without retraining.

| Task                      | Algorithm | PyBullet (trained here) | MuJoCo (never seen) |
| ------------------------- | --------- | ----------------------- | ------------------- |
| Reach                     | all three | 100%                    | 100%                |
| Push                      | DDPG      | 100%, 100%              | 100%, 98%           |
| Push                      | SAC       | 100%, 100%              | 98%, 98%            |
| Pick and place, new start | DDPG      | 100%                    | 100%                |
| Pick and place, new start | SAC       | 100%                    | 88%                 |

<div class="caption">This is a separate test run, so the PyBullet numbers can differ slightly from the table above.</div>

{% include video.liquid path="assets/Projects/Panda_arm_RL/tasks/push_two_engines.mp4" title="Push in PyBullet and MuJoCo" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Push with SAC in both engines. The video of pick and place in both engines is at the top of the page.</div>

### Domain randomization

Domain randomization trains in a slightly different world every attempt: other friction, mass and motor strength, sensor noise and delays. The idea is that the policy then copes with anything. I trained two push runs that way and changed the conditions in MuJoCo step by step.

{% include figure.liquid path="assets/Projects/Panda_arm_RL/tasks/stress.png" alt="Push under changed conditions in MuJoCo" class="img-fluid rounded z-depth-1" zoomable=true caption="Push in MuJoCo under changed conditions, 64 tests per point. Dots in the last chart are single runs." %}

- It helped with large sensor errors (73% instead of 48%) and with a 40 ms delay (88% instead of 68%).
- It hurt at double friction: 38% instead of 86%. In PyBullet the same policies handled double friction well, so this skill did not carry over. I do not know why yet.
- With everything random at once, plain DDPG did best (95%), without any randomization.

## What does not work yet

Slide, flip and stack are still unsolved. Flip and stack both need a firm grasp first, so the new start that fixed pick and place is the next thing to try there.

## Where it started

The first version of this project trained the Panda arm with DDPG and PPO.

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/Projects/Panda_arm_RL/reach.gif" title="Panda Arm Simulation" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    The Panda Arm simulated in a virtual environment, setting the stage for advanced RL training.
</div>

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid path="assets/Projects/Panda_arm_RL/DDPG_episodes/5.gif" title="DDPG, episode 5" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid path="assets/Projects/Panda_arm_RL/DDPG_episodes/50.gif" title="DDPG, episode 50" class="img-fluid rounded z-depth-1" %}
    </div>
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid path="assets/Projects/Panda_arm_RL/DDPG_episodes/200.gif" title="DDPG, episode 200" class="img-fluid rounded z-depth-1" %}
    </div>
</div>

<div class="caption">DDPG in the first version, after 5, 50 and 200 episodes.</div>

The tasks come from [panda-gym](https://github.com/qgallouedec/panda-gym) and [Gymnasium-Robotics](https://robotics.farama.org/).
