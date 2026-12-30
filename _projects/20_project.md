---
layout: page
title: Reinforcement Learning, Exercise by Exercise
description: Ten assignments from bandits and dynamic programming to DQN and policy gradients, with plots and animations
img: assets/img/thumbs/rl_exercises.jpg
tags: formatting math
importance: 3
category: work
clip: rl_exercises
toc:
  sidebar: left
---

These are the exercises from the reinforcement learning course I took at Northeastern University (CS 5180, fall 2022, taught by Christopher Amato). They follow the book by Sutton and Barto, from choosing between slot machines to landing a spacecraft with a neural network. The plots and animations come from new Python versions of the exercises, run in December 2026.

## Best results

{% include video.liquid path="assets/Projects/rl_exercises/lander.mp4" title="Lunar Lander at three moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption"><a href="#exercise-8-deep-q-networks">Exercise 8</a>: the same DQN agent before, during and after training. All 5 trained agents score above 200, which counts as solved.</div>

<div class="row">
  <div class="col-md mt-3">
    {% include video.liquid path="assets/Projects/rl_exercises/racetrack.mp4" title="Learned drives on both racetracks" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption"><a href="#exercise-4-monte-carlo-methods">Exercise 4</a>: cars that learned to take the corner by watching a random driver.</div>
  </div>
  <div class="col-md mt-3">
    {% include video.liquid path="assets/Projects/rl_exercises/shortcut.mp4" title="Three agents before and after a shortcut opens" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption"><a href="#exercise-6-planning-and-learning">Exercise 6</a>: a shortcut opens, and only the agent on the right makes full use of it.</div>
  </div>
</div>

| Part                                                                                  | Exercises                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [1. Foundations](#part-1-foundations)                                                 | [0 First maze](#exercise-0-a-first-maze), [1 Bandits](#exercise-1-bandits), [2 Markov decision processes](#exercise-2-markov-decision-processes), [3 Dynamic programming](#exercise-3-dynamic-programming) |
| [2. Learning from experience](#part-2-learning-from-experience)                       | [4 Monte Carlo](#exercise-4-monte-carlo-methods), [5 SARSA and Q-learning](#exercise-5-temporal-difference-learning), [6 Planning](#exercise-6-planning-and-learning)                                      |
| [3. Neural networks and larger problems](#part-3-neural-networks-and-larger-problems) | [7 Function approximation](#exercise-7-function-approximation), [8 Deep Q-networks](#exercise-8-deep-q-networks), [9 Policy gradients](#exercise-9-policy-gradients)                                       |

## Part 1: Foundations

How do you make good decisions? First by trying things out, in a maze and with slot machines. Then by calculation, when all the rules of the world are known.

### Exercise 0: a first maze

**Task:** build the Four Rooms maze and compare simple policies in it.

The agent starts at the bottom left (S) and earns 1 for reaching the top right (G), which sends it back to the start. With probability 0.2 a move slips to one side.

{% include video.liquid path="assets/Projects/rl_exercises/walks.mp4" title="Four policies walking through Four Rooms" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">The first 600 steps. Darker cells were visited more often.</div>

{% include figure.liquid path="assets/Projects/rl_exercises/policies.png" alt="Goals reached by four policies" class="img-fluid rounded z-depth-1" zoomable=true caption="10 runs of 10,000 steps for every policy; the black line is the average." %}

- A random walk reaches the goal about 8 times in 10,000 steps.
- Choosing up and right a little more often (34% each instead of 25%) already gives 40.
- Preferring left almost never leaves the first rooms.
- A policy that knows the map gets 359. A learning agent has to close this gap without being given the map.

{% include figure.liquid path="assets/Projects/rl_exercises/visits.png" alt="Where the four policies spend their time" class="img-fluid rounded z-depth-1" zoomable=true %}

### Exercise 1: bandits

**Task:** find the best of ten slot machines while playing them.

{% include figure.liquid path="assets/Projects/rl_exercises/problem.png" alt="Reward distributions of ten arms" class="img-fluid rounded z-depth-1" zoomable=true %}

Every estimate is updated step by step, without storing old rewards:

$$
Q_{n+1} = Q_n + \frac{1}{n} \left( R_n - Q_n \right)
$$

An ε-greedy player takes the best estimate, but with probability ε a random arm. UCB instead adds a bonus for arms it knows little about:

$$
A_t = \arg\max_a \left[ Q_t(a) + c \sqrt{\frac{\ln t}{N_t(a)}} \right]
$$

{% include video.liquid path="assets/Projects/rl_exercises/estimates.mp4" title="Estimates of greedy, epsilon-greedy and UCB" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">One bandit. Lines are the true rewards, dots the estimates, and bigger dots mean more plays. In this run the greedy player settles on the wrong arm.</div>

{% include figure.liquid path="assets/Projects/rl_exercises/epsilon_greedy.png" alt="Average reward and best arm for three values of epsilon" class="img-fluid rounded z-depth-1" zoomable=true caption="Average of 2,000 bandits with 95% confidence bands." %}

After 1,000 steps, the greedy player chooses the best arm in 37% of the games, ε = 0.01 in 58% and ε = 0.1 in 80%. In the long run ε = 0.01 would win, because it wastes fewer steps on random arms once it knows the best one.

{% include figure.liquid path="assets/Projects/rl_exercises/optimism_and_ucb.png" alt="Optimistic starts and UCB" class="img-fluid rounded z-depth-1" zoomable=true %}

Starting with estimates that are far too high (5 instead of 0) makes even a greedy player explore: every arm disappoints, so it tries the next one. Here this was the best method, with 86% at the end.

{% include figure.liquid path="assets/Projects/rl_exercises/spikes.png" alt="Spikes at the start of learning" class="img-fluid rounded z-depth-1" zoomable=true %}

**Why the spikes?** Both methods try every arm once in the first 10 steps. In step 11 all games pick the arm that looked best, so the reward jumps. That arm then loses its bonus (UCB) or its high estimate (optimistic start), the players move on to worse arms, and the reward drops again.

### Exercise 2: Markov decision processes

**Task:** describe problems as states, actions and probabilities, and check the Bellman equation with numbers.

{% include figure.liquid path="assets/Projects/rl_exercises/dynamics.png" alt="Transition probabilities for three moves in Four Rooms" class="img-fluid rounded z-depth-1" zoomable=true caption="The dynamics of Four Rooms for three moves: walls and slips decide where the agent can end up." %}

The value of a state is the reward to expect plus the discounted value of the next state:

$$
v_\pi(s) = \sum_a \pi(a \mid s) \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \, v_\pi(s') \right]
$$

{% include figure.liquid path="assets/Projects/rl_exercises/grid_values.png" alt="Values of a 5 by 5 grid world for three cases" class="img-fluid rounded z-depth-1" zoomable=true %}

- **Random policy:** the center is worth 0.67, exactly 0.9 times the average of its four neighbors.
- **Best policy:** the center is worth 17.80, 0.9 times its best neighbor.
- **Adding 1 to every reward** adds the same constant to every state, $$c / (1 - \gamma) = 10$$, so the best policy stays the same. That is only true for tasks that never end. In a maze with an exit, a positive reward for every step would teach the agent to stay inside.

For the recycling robot, the two Bellman equations can be solved directly: $$v(\text{high}) = 79.0$$ and $$v(\text{low}) = 67.4$$. Applying the equations again and again reaches the same numbers, which is the idea behind the next exercise.

{% include video.liquid path="assets/Projects/rl_exercises/recycling_robot.mp4" title="Values of the recycling robot converging" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

### Exercise 3: dynamic programming

**Task:** compute the best policy when the rules of the world are known.

Value iteration turns the Bellman equation into an update and repeats it for all states:

$$
v_{k+1}(s) = \max_a \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \, v_k(s') \right]
$$

{% include video.liquid path="assets/Projects/rl_exercises/value_iteration.mp4" title="Value iteration on the grid world" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">The value spreads from the two jump cells in the top row, and the arrows settle long before the numbers do.</div>

{% include figure.liquid path="assets/Projects/rl_exercises/grid.png" alt="Value iteration and policy iteration give the same result" class="img-fluid rounded z-depth-1" zoomable=true %}

Value iteration needed 111 sweeps. Policy iteration switches between evaluating a policy and improving it, and got to the same values with only 3 policies.

#### Jack's car rental

Jack rents out cars at two places for \$10 each and can move up to five cars overnight for \$2 each. How many should he move?

{% include figure.liquid path="assets/Projects/rl_exercises/cars_original.png" alt="Policies for the original car rental problem" class="img-fluid rounded z-depth-1" zoomable=true caption="Blue: move cars from the first to the second place. Red: the other way." %}

In the second version, an employee takes one car to the second place for free, and more than 10 cars at one place cost \$4 for extra parking.

{% include figure.liquid path="assets/Projects/rl_exercises/cars_modified.png" alt="Policies for the modified car rental problem" class="img-fluid rounded z-depth-1" zoomable=true %}

The policy changes as expected: one car is moved to the second place almost everywhere, because it costs nothing. The lines near 10 cars appear because moving a few cars there avoids the parking fee.

{% include video.liquid path="assets/Projects/rl_exercises/cars_policies.mp4" title="Policy iteration for both car rental problems" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

{% include figure.liquid path="assets/Projects/rl_exercises/cars_values.png" alt="Value of both car rental problems" class="img-fluid rounded z-depth-1" zoomable=true %}

## Part 2: Learning from experience

Usually nobody tells the agent the rules. These three exercises learn from what happens: after a whole episode, after every single step, and by replaying remembered steps.

### Exercise 4: Monte Carlo methods

**Task:** learn from complete episodes, without knowing the rules of the world.

#### Blackjack

First the value of a player who only stops at 20 or 21. After 10,000 games the rare hands with a usable ace are still noisy; after 500,000 the surface is smooth.

{% include figure.liquid path="assets/Projects/rl_exercises/blackjack_values.png" alt="Value of the blackjack player who sticks on 20 or 21" class="img-fluid rounded z-depth-1" zoomable=true %}

Then the best way to play, learned from 3 million games that start with random hands (exploring starts):

{% include figure.liquid path="assets/Projects/rl_exercises/blackjack_policy.png" alt="Learned blackjack policy and its value" class="img-fluid rounded z-depth-1" zoomable=true %}

It is nearly the known strategy: always stop at 17 without an ace, and stop much earlier when the dealer shows a weak card (4 to 6).

#### Four Rooms again

{% include figure.liquid path="assets/Projects/rl_exercises/four_rooms.png" alt="Monte Carlo control in Four Rooms" class="img-fluid rounded z-depth-1" zoomable=true caption="10 runs with 10,000 episodes. The dashed line is a perfect walk without slips." %}

This shows why exploration matters. Without it (ε = 0) the agent keeps repeating the first way it found, and its return stays at 0.20. With ε = 0.1 it reaches 0.72.

#### Racetrack

The car can change its speed by one in each direction per step, sometimes the change fails, and leaving the track means starting again.

{% include video.liquid path="assets/Projects/rl_exercises/racetrack.mp4" title="Learned drives on both racetracks" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Learned drives from different starting positions, after 10,000 races on track 1 and 60,000 on track 2.</div>

{% include figure.liquid path="assets/Projects/rl_exercises/racetrack_curves.png" alt="Learning curves on both racetracks" class="img-fluid rounded z-depth-1" zoomable=true caption="10 runs with 2,000 races each." %}

- **On-policy** learning drives with the policy it improves. It learns faster: 39 steps on track 1 and 26 on track 2.
- **Off-policy** learning watches a driver who acts completely at random and works out the best policy from that, using importance sampling. It only learns from the last part of each race, so after 2,000 races it still gets stuck in some positions. With more races it finds the clean drives in the animation, with 9 to 13 steps.

### Exercise 5: temporal-difference learning

**Task:** learn after every step instead of waiting for the end of the episode.

The three methods only differ in what they expect to happen next:

| Method         | Learning target                                               |
| -------------- | ------------------------------------------------------------- |
| SARSA          | $$R + \gamma \, Q(S', A')$$, the action really taken next     |
| Expected SARSA | $$R + \gamma \sum_a \pi(a \mid S') \, Q(S', a)$$, the average |
| Q-learning     | $$R + \gamma \max_a Q(S', a)$$, the best action               |

In the windy grid, some columns push the agent up by one or two cells.

{% include video.liquid path="assets/Projects/rl_exercises/sarsa_learning.mp4" title="Values learned by SARSA on the windy grid" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">SARSA learning: darker cells are believed to be further from the goal. The line is the path without exploration, when it arrives.</div>

{% include video.liquid path="assets/Projects/rl_exercises/windy_paths.mp4" title="Best paths with three sets of moves" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">Best paths found by Q-learning. Arrows show the wind.</div>

{% include figure.liquid path="assets/Projects/rl_exercises/windy_curves.png" alt="Finished episodes on the windy grid" class="img-fluid rounded z-depth-1" zoomable=true %}

- With four moves the best path takes 15 steps, with diagonal moves only 7. Standing still as a ninth action does not help.
- Q-learning and Expected SARSA found the shortest path in all 10 runs.
- SARSA learns more slowly here. Its values keep moving with every random step, so with four moves the path at the very end did not reach the goal in 7 of 10 runs.

#### Bias and variance

What does the start state learn from? Monte Carlo uses the real return, TD(0) its own estimate of the next state.

{% include figure.liquid path="assets/Projects/rl_exercises/bias_variance.png" alt="Learning targets of TD and Monte Carlo" class="img-fluid rounded z-depth-1" zoomable=true %}

TD(0) hardly varies but starts far from the truth, because its estimates start at zero. The bias shrinks from 15 to 4 as training goes from 1 to 50 episodes. Monte Carlo is right on average from the start, but its targets are spread out.

### Exercise 6: planning and learning

**Task:** remember what the world did, and practice on that memory between real steps.

Dyna-Q replays 250 remembered steps after every real one. Dyna-Q+ adds a bonus for actions that have not been tried for a time $$\tau$$, so that it notices when the world changes:

$$
r + \kappa \sqrt{\tau}
$$

{% include video.liquid path="assets/Projects/rl_exercises/shortcut.mp4" title="Three agents before and after a shortcut opens" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">After 3,000 steps a shortcut opens on the right. Dyna-Q never notices, the full Dyna-Q+ does.</div>

{% include figure.liquid path="assets/Projects/rl_exercises/changing_mazes.png" alt="Goals reached in both changing mazes" class="img-fluid rounded z-depth-1" zoomable=true caption="10 runs with 95% confidence bands." %}

**Does the small footnote in the book matter?** Yes. It says that planning should also consider actions that were never tried. Without it, the bonus alone made the agent worse than plain Dyna-Q: it keeps going back to places it already knows. With it, Dyna-Q+ was the best agent in both mazes.

#### Random wind

If the wind is random, remembering only the last result of an action is wrong. My version of the model stores every result it has seen and draws one of them when planning.

{% include figure.liquid path="assets/Projects/rl_exercises/random_wind.png" alt="Dyna-Q with random wind" class="img-fluid rounded z-depth-1" zoomable=true %}

With 50 planning steps, an episode takes 30 steps at the end of training, against 123 without planning.

#### Monte Carlo tree search

Instead of learning a full table, tree search only looks ahead from the current state. This is the random walk A to E, where only the right end pays 1.

{% include video.liquid path="assets/Projects/rl_exercises/tree_search.mp4" title="Eight rounds of Monte Carlo tree search" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

After 8 rounds, going right has earned 4 out of 6 and going left 0 out of 2, so the search goes right.

## Part 3: Neural networks and larger problems

A table with one value per state stops working when there are too many states. Here a few weights or a neural network take its place, first for the values and then for the policy itself.

### Exercise 7: function approximation

**Task:** replace the table by a few weights, so that similar states share what they learn.

$$
\mathbf{w} \leftarrow \mathbf{w} + \alpha \left[ R + \gamma \, \hat q(S', A', \mathbf{w}) - \hat q(S, A, \mathbf{w}) \right] \nabla \hat q(S, A, \mathbf{w})
$$

{% include figure.liquid path="assets/Projects/rl_exercises/groupings.png" alt="Three ways to group the cells of Four Rooms" class="img-fluid rounded z-depth-1" zoomable=true caption="Cells with the same color share their values." %}

{% include video.liquid path="assets/Projects/rl_exercises/learning.mp4" title="Values learned with three groupings" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

{% include figure.liquid path="assets/Projects/rl_exercises/aggregation.png" alt="Learning curves for three groupings" class="img-fluid rounded z-depth-1" zoomable=true caption="30 runs of 100 episodes." %}

- **Tiles of 2 × 2** learn about twice as fast as single cells, but end slightly lower (0.66 against 0.70).
- **Whole rooms** start fastest and then stop improving. One room needs different moves in different places.

#### Linear features

{% include figure.liquid path="assets/Projects/rl_exercises/linear_features.png" alt="Learning curves for linear features" class="img-fluid rounded z-depth-1" zoomable=true %}

Coordinates alone are not enough. A value that is linear in x and y has no way to describe walls and doors, so these agents almost never arrive. Adding the true distance to the goal helps a little (0.15), but stays far below the table.

{% include figure.liquid path="assets/Projects/rl_exercises/value_maps.png" alt="Learned values for five descriptions of the state" class="img-fluid rounded z-depth-1" zoomable=true %}

{% include figure.liquid path="assets/Projects/rl_exercises/sarsa_or_q.png" alt="SARSA and Q-learning with grouped cells" class="img-fluid rounded z-depth-1" zoomable=true caption="SARSA and Q-learning are almost the same here." %}

### Exercise 8: deep Q-networks

**Task:** use a neural network for the values.

#### Warm-up: fitting a curve

{% include video.liquid path="assets/Projects/rl_exercises/parabola_learning.mp4" title="Two networks learning a parabola" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

{% include figure.liquid path="assets/Projects/rl_exercises/parabola.png" alt="Four networks fitted to a parabola" class="img-fluid rounded z-depth-1" zoomable=true %}

Two layers with 8 neurons are enough inside the range they were trained on: the typical error is 0.34 on values up to 101, and 0.13 with 64 neurons. Outside that range every network continues in a straight line and is off by about 20. A network only knows what it has seen.

#### DQN

DQN trains the network on random old steps from a memory, and uses a second, slowly updated copy with weights $$\theta^-$$ for the targets. Both keep the training stable. Double DQN chooses the next action with one network and rates it with the other, against values that are too high:

$$
y_{\text{DQN}} = r + \gamma \max_a Q(s', a; \theta^-), \qquad y_{\text{Double}} = r + \gamma \, Q\left(s', \arg\max_a Q(s', a; \theta); \theta^-\right)
$$

{% include figure.liquid path="assets/Projects/rl_exercises/dqn_curves.png" alt="DQN learning curves for three tasks" class="img-fluid rounded z-depth-1" zoomable=true caption="5 runs for every agent with 95% confidence bands." %}

|                        | At the end of training | Tested without exploration, all 5 runs |
| ---------------------- | ---------------------- | -------------------------------------- |
| Four Rooms, DQN        | -26                    | -24 to -26                             |
| Four Rooms, Double DQN | -26                    | -24 to -25                             |
| CartPole               | 486                    | 500 in every run (perfect)             |
| Lunar Lander           | 236                    | 222 to 260 (200 counts as solved)      |

- **Double DQN** made no difference in Four Rooms. The maze is small, and every step costs the same.
- **Lunar Lander** first learns not to crash and hovers for a long time, which earns little. Landing comes later.

{% include figure.liquid path="assets/Projects/rl_exercises/four_rooms_values.png" alt="Values of the network during training in Four Rooms" class="img-fluid rounded z-depth-1" zoomable=true caption="What the network believes about Four Rooms. Every step costs 1, so the values are roughly minus the discounted number of steps to the goal." %}

{% include video.liquid path="assets/Projects/rl_exercises/cartpole.mp4" title="CartPole at three moments of training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">CartPole: keep the pole upright for up to 500 steps.</div>

### Exercise 9: policy gradients

**Task:** learn the policy directly, without choosing actions from values.

REINFORCE makes actions more likely when the return that followed was high. The baseline subtracts what was expected anyway, so that only surprises count:

$$
\theta \leftarrow \theta + \alpha \, \left( G_t - \hat v(S_t) \right) \nabla \ln \pi(A_t \mid S_t, \theta)
$$

{% include video.liquid path="assets/Projects/rl_exercises/policy.mp4" title="Policies of REINFORCE with and without baseline" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

<div class="caption">The policy as arrows. It starts random, and slowly learns to go right, then up.</div>

{% include figure.liquid path="assets/Projects/rl_exercises/curves.png" alt="Learning curves of REINFORCE with and without baseline" class="img-fluid rounded z-depth-1" zoomable=true %}

With the baseline, the return over the last 200 episodes is 0.55 instead of 0.44, and all 10 runs end close together. Both are still below the simple table methods of exercises 4 and 7 (0.70 to 0.72). They need many episodes, and this small network has to describe the whole maze with one smooth policy.

## What I take from it

- **Exploration decides a lot.** The same algorithm fails or works in Four Rooms depending on ε alone.
- **Simple can win.** In a maze with 104 cells, a table learns in 100 episodes what the policy network has not reached after 2,000.
- **Reuse experience.** Planning in Dyna-Q and the memory of DQN are the same idea: learn more than once from every real step.
