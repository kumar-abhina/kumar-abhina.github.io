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

These are the exercises from the reinforcement learning course I took at Northeastern University (CS 5180, fall 2022, taught by Christopher Amato). They follow the book by Sutton and Barto, from choosing between slot machines to landing a spacecraft with a neural network. The plots and animations come from new Python versions of the exercises, run in December 2026. Each chapter ends with written answers and proofs, and topics from the book that the course left out are added where they belong.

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

| Part                                                                                  | Exercises                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [1. Foundations](#part-1-foundations)                                                 | [0 First maze](#exercise-0-a-first-maze), [1 Bandits](#exercise-1-bandits), [2 Markov decision processes](#exercise-2-markov-decision-processes), [3 Dynamic programming](#exercise-3-dynamic-programming)                         |
| [2. Learning from experience](#part-2-learning-from-experience)                       | [4 Monte Carlo](#exercise-4-monte-carlo-methods), [5 SARSA and Q-learning](#exercise-5-temporal-difference-learning), [6 Planning](#exercise-6-planning-and-learning), [Eligibility traces](#beyond-the-course-eligibility-traces) |
| [3. Neural networks and larger problems](#part-3-neural-networks-and-larger-problems) | [7 Function approximation](#exercise-7-function-approximation), [8 Deep Q-networks](#exercise-8-deep-q-networks), [9 Policy gradients](#exercise-9-policy-gradients), [Average reward](#beyond-the-course-average-reward)          |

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

<!-- answers bandits -->

#### Answers and proofs: bandits

Click a title to open it. The results were checked with code.

{% details **Question 1. Which steps were surely random?** %}

Four arms, all estimates start at 0, and ties are broken at random. An ε-greedy player may explore on any step, so a step is _surely_ random only if the chosen arm did not have the highest estimate.

| Step | Estimates before the step | Chosen | Verdict                                     |
| ---- | ------------------------- | ------ | ------------------------------------------- |
| 1    | 0, 0, 0, 0                | 1      | tie, could be either                        |
| 2    | −1, 0, 0, 0               | 2      | tie, could be either                        |
| 3    | −1, 1, 0, 0               | 2      | best arm, could be either                   |
| 4    | −1, −0.5, 0, 0            | 2      | **surely random**: arms 3 and 4 were better |
| 5    | −1, 0.33, 0, 0            | 3      | **surely random**: arm 2 was better         |

Steps 1 to 3 are not surely greedy either, because a random choice can also hit the best arm.

{% include figure.liquid path="assets/Projects/rl_exercises/surely_random.png" alt="Estimates before each of the five steps" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Book proof. An average without storing the rewards** %}

$$Q_{n+1}$$ is the average of the first $$n$$ rewards. Take the last reward out of the sum:

$$
Q_{n+1} = \frac{1}{n} \sum_{i=1}^{n} R_i = \frac{1}{n} \left( R_n + (n-1) \, Q_n \right) = Q_n + \frac{1}{n} \left( R_n - Q_n \right)
$$

So one stored number and a counter are enough. The pattern _new = old + step size × (target − old)_ returns in every later exercise.

{% enddetails %}

{% details **Question 2. How much does every old reward count?** %}

Write the update as a mix of the new reward and the old estimate, and insert it into itself again and again:

$$
\begin{aligned}
Q_{n+1} &= \alpha_n R_n + (1 - \alpha_n) \, Q_n \\
&= \alpha_n R_n + (1 - \alpha_n) \, \alpha_{n-1} R_{n-1} + (1 - \alpha_n)(1 - \alpha_{n-1}) \, Q_{n-1} \\
&= Q_1 \prod_{j=1}^{n} (1 - \alpha_j) + \sum_{i=1}^{n} \alpha_i R_i \prod_{j=i+1}^{n} (1 - \alpha_j)
\end{aligned}
$$

A reward counts with the step size it was learned with, times whatever all later steps left over. Two special cases:

- Step size $$1/n$$ gives every reward the weight $$1/n$$. The first factor, $$1 - \alpha_1 = 0$$, removes the starting estimate.
- A constant step size gives $$\alpha (1 - \alpha)^{n-i}$$, so old rewards fade exponentially.

```python
import numpy as np

rng = np.random.default_rng(0)
sizes, rewards, q = rng.random(12), rng.normal(size=12), 3.0
for a, r in zip(sizes, rewards):
    q += a * (r - q)  # the update, step by step
weights = [sizes[i] * np.prod(1 - sizes[i + 1:]) for i in range(12)]
formula = 3.0 * np.prod(1 - sizes) + weights @ rewards
assert np.isclose(q, formula)
```

{% include figure.liquid path="assets/Projects/rl_exercises/step_size_weights.png" alt="Weight of every reward for three choices of the step size" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Question 3. When is an estimate biased?** %}

An estimate is unbiased if its expected value is the true value $$q_*$$. Every reward of the arm has $$\mathbb{E}[R_i] = q_*$$.

**(a) The sample average is unbiased.** For $$n > 1$$:

$$
\mathbb{E}[Q_n] = \frac{1}{n-1} \sum_{i=1}^{n-1} \mathbb{E}[R_i] = \frac{(n-1) \, q_*}{n-1} = q_*
$$

**(b) A constant step size with $$Q_1 = 0$$ is biased.** Use the weights from question 2. The weights of all rewards sum to $$1 - (1 - \alpha)^{n-1}$$, so

$$
\mathbb{E}[Q_n] = (1 - \alpha)^{n-1} Q_1 + \left( 1 - (1 - \alpha)^{n-1} \right) q_*
$$

With $$Q_1 = 0$$ this is smaller in size than $$q_*$$, unless $$q_*$$ happens to be 0.

**(c) It is unbiased only if $$Q_1 = q_*$$.** The bias is the difference

$$
\mathbb{E}[Q_n] - q_* = (1 - \alpha)^{n-1} \left( Q_1 - q_* \right)
$$

and the first factor is never 0 for $$0 < \alpha < 1$$.

**(d) The bias disappears in the long run.** Since $$0 < 1 - \alpha < 1$$, the factor $$(1 - \alpha)^{n-1}$$ goes to 0, so $$\mathbb{E}[Q_n] \to q_*$$.

**(e) In practice it stays biased.** Nobody knows $$q_*$$ in advance, so $$Q_1$$ is a guess, and learning stops after finitely many steps. A small $$\alpha$$ also makes the bias fade slowly. Optimistic starts even use this bias on purpose, to make the player explore.

The average of 100,000 simulated runs lies within 0.0012 of the formula:

{% include figure.liquid path="assets/Projects/rl_exercises/bias.png" alt="Average estimate of 100,000 runs against the derived formula" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Question 4. Softmax with two actions is the sigmoid** %}

Divide the numerator and the denominator by $$e^{H_1}$$:

$$
\pi(1) = \frac{e^{H_1}}{e^{H_1} + e^{H_2}} = \frac{1}{1 + e^{-(H_1 - H_2)}} = \sigma(H_1 - H_2)
$$

Only the difference between the preferences matters. On the left are three different curves. Drawn against the difference, they all fall on the sigmoid:

{% include figure.liquid path="assets/Projects/rl_exercises/two_actions.png" alt="Softmax of two actions and the sigmoid" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Question 5. Which reward does every ε settle at?** %}

With $$\varepsilon > 0$$ every arm is tried infinitely often, so the estimates become correct. From then on the player takes the best arm with probability $$1 - \varepsilon$$, and otherwise any arm at random:

$$
\lim_{t \to \infty} \mathbb{E}[R_t] = (1 - \varepsilon) \, \max_a q_*(a) + \varepsilon \, \frac{1}{k} \sum_a q_*(a)
$$

| ε    | Derived limit | Measured, last 2,000 of 20,000 steps |
| ---- | ------------- | ------------------------------------ |
| 0.1  | 1.385         | 1.382                                |
| 0.01 | 1.522         | 1.516                                |
| 0    | none          | 1.045                                |

A larger ε finds the best arm sooner but keeps paying for random moves. Without exploration there is no such limit: the player often gets stuck on an arm that merely looked good early.

{% include figure.liquid path="assets/Projects/rl_exercises/long_run.png" alt="Average reward of three values of epsilon over 20,000 steps" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Book proof. The gradient bandit climbs the expected reward** %}

A gradient bandit keeps a preference $$H(a)$$ for every arm, plays with softmax probabilities $$\pi(a)$$, and updates all preferences after each reward:

$$
H(a) \leftarrow H(a) + \alpha \, (R - B) \left( \mathbb{1}_{A = a} - \pi(a) \right)
$$

**Claim:** on average, this is a step uphill on the expected reward $$J = \sum_x \pi(x) \, q_*(x)$$.

**1. Derivative of softmax.** With $$S = \sum_y e^{H(y)}$$, the quotient rule gives

$$
\frac{\partial \pi(x)}{\partial H(a)} = \frac{\mathbb{1}_{a=x} \, e^{H(x)} S - e^{H(x)} e^{H(a)}}{S^2} = \pi(x) \left( \mathbb{1}_{a=x} - \pi(a) \right)
$$

**2. A baseline changes nothing on average.** The probabilities always sum to 1, so their derivatives sum to 0. Any number $$B$$ that does not depend on the action can be subtracted:

$$
\frac{\partial J}{\partial H(a)} = \sum_x q_*(x) \, \frac{\partial \pi(x)}{\partial H(a)} = \sum_x \left( q_*(x) - B \right) \pi(x) \left( \mathbb{1}_{a=x} - \pi(a) \right)
$$

**3. Read the sum as an average.** It is weighted with $$\pi(x)$$, the probability of playing arm $$x$$, and the average reward of that arm is $$q_*(x)$$. Therefore

$$
\frac{\partial J}{\partial H(a)} = \mathbb{E} \left[ (R - B) \left( \mathbb{1}_{A = a} - \pi(a) \right) \right]
$$

which is the update without $$\alpha$$. Exercise 9 uses the same idea with a neural network.

```python
import numpy as np

def softmax(h):
    return np.exp(h) / np.exp(h).sum()

h, q = np.random.default_rng(0).normal(size=(2, 5))
pi, e = softmax(h), np.eye(5)
slope = [(softmax(h + d) @ q - softmax(h - d) @ q) / 2e-5 for d in 1e-5 * e]
for B in (0, 7):
    update = sum(pi[x] * (q[x] - B) * (e[x] - pi) for x in range(5))
    assert np.allclose(update, slope, atol=1e-8)
```

The baseline does not change the average step, but it makes single steps much less noisy. Here all rewards lie around 4. With a baseline (the average of earlier rewards) and α = 0.1 the player finds the best arm in 85% of the games, without it in 49%. On the right, the average update equals the measured slope, even for a baseline of 1,000:

{% include figure.liquid path="assets/Projects/rl_exercises/gradient_bandit.png" alt="Gradient bandit with and without baseline, and the numerical check of the proof" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Book exercise. Arms that change over time** %}

The weights from question 2 matter when the true values drift. Here all arms start equal, and after every step each true value moves a little at random. The plain average still counts ancient rewards and finds the best arm in 45% of the last 1,000 steps. A constant step size forgets them and reaches 77%.

{% include figure.liquid path="assets/Projects/rl_exercises/drifting.png" alt="Sample average and constant step size on drifting arms" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

<!-- end answers bandits -->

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

<!-- answers bellman_equations -->

#### Answers and proofs: Markov decision processes

Click a title to open it. The results were checked with code.

{% details **Question 1. Four Rooms as a Markov decision process** %}

**(a)** The states are the 104 free cells, $$\mathcal{S} = \{ (x, y) : \text{no wall} \}$$, and the actions are $$\mathcal{A} = \{ \text{up}, \text{down}, \text{left}, \text{right} \}$$.

**(b)** A move works with probability 0.8 and slips to each side with probability 0.1. Running into a wall means staying.

| State and action | Next state | Reward | Probability | Why                                           |
| ---------------- | ---------- | ------ | ----------- | --------------------------------------------- |
| (0, 0), down     | (0, 0)     | 0      | 0.9         | down is a wall (0.8), slipping left too (0.1) |
| (0, 0), down     | (1, 0)     | 0      | 0.1         | slips right                                   |
| (1, 5), up       | (1, 6)     | 0      | 0.8         | through the doorway                           |
| (1, 5), up       | (1, 5)     | 0      | 0.2         | walls on both sides                           |
| (9, 10), right   | (10, 10)   | 1      | 0.8         | reaches the goal                              |
| (9, 10), right   | (9, 10)    | 0      | 0.1         | slips up into the wall                        |
| (9, 10), right   | (9, 9)     | 0      | 0.1         | slips down                                    |

{% enddetails %}

{% details **Question 2. What does the return tell the agent?** %}

**(a) Balancing a pole.** The reward is −1 when the pole falls and 0 otherwise. In an episode that ends with the fall at time $$T$$, only one term of the return is left:

$$
G_t = \sum_{k=t+1}^{T} \gamma^{k-t-1} R_k = -\gamma^{T-t-1}
$$

If the task continues after each fall, all later falls $$T_1 < T_2 < \dots$$ count too:

$$
G_t = -\sum_{i : \, T_i > t} \gamma^{T_i - t - 1}
$$

Both push the agent to fall as late as possible. The continuing return is always a little lower. For a fall every 25 steps and $$\gamma = 0.9$$, it is −0.086 right after a fall, against −0.080 in one episode.

**(b) The maze that does not improve.** With +1 for escaping, 0 otherwise and no discount, every escape has the return 1, after 10 steps or after 10,000. The agent was told to escape _at some point_, not to hurry. Either a discount ($$G = \gamma^{T-1}$$) or −1 for every step makes shorter paths better:

{% include figure.liquid path="assets/Projects/rl_exercises/returns.png" alt="Returns of the falling pole and of three reward designs for a maze" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Question 3. Adding a constant to every reward** %}

**(a) In a task that never ends, nothing important changes.** Add $$c$$ to every reward in the return:

$$
v'_\pi(s) = \mathbb{E}_\pi \left[ \sum_{k=0}^{\infty} \gamma^k \left( R_{t+k+1} + c \right) \Big| \, S_t = s \right] = v_\pi(s) + \sum_{k=0}^{\infty} \gamma^k c = v_\pi(s) + \frac{c}{1 - \gamma}
$$

The extra part $$v_c = c / (1 - \gamma)$$ is the same for all states and all policies. Every comparison between policies stays the same. Only the gaps between rewards matter, not their signs.

**(b) In a task that ends, it can change everything.** The sum now stops at the end of the episode:

$$
\sum_{k=0}^{T-t-1} \gamma^k c = c \, \frac{1 - \gamma^{T-t}}{1 - \gamma}
$$

This depends on how long the episode lasts. For $$c > 0$$ long episodes become attractive. In this corridor every step costs 1, and the best policy walks to the exit. Add 2 to every reward and each step _earns_ 1. Now the best policy never leaves:

{% include figure.liquid path="assets/Projects/rl_exercises/constant_with_an_exit.png" alt="A corridor with an exit, with a cost and with a bonus for every step" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Book proof. Where the Bellman equation comes from** %}

Split the first reward off the return: $$G_t = R_{t+1} + \gamma \, G_{t+1}$$. Then average over the action, the next state and the reward:

$$
\begin{aligned}
v_\pi(s) &= \mathbb{E}_\pi \left[ R_{t+1} + \gamma \, G_{t+1} \mid S_t = s \right] \\
&= \sum_a \pi(a \mid s) \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \, \mathbb{E}_\pi [ G_{t+1} \mid S_{t+1} = s' ] \right] \\
&= \sum_a \pi(a \mid s) \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \, v_\pi(s') \right]
\end{aligned}
$$

The second line uses the Markov property: once $$s'$$ is known, the future does not depend on how the agent got there.

{% enddetails %}

{% details **Question 4. The Bellman equation with numbers** %}

**(a) Random policy.** All rewards around the center cell are 0, and each neighbor is reached with probability 1/4:

$$
v_\pi = \tfrac{1}{4} \cdot 0.9 \cdot (2.3 + 0.4 - 0.4 + 0.7) = 0.675 \approx 0.7
$$

**(b) Best policy.** It goes up or left, and both neighbors are worth 19.8:

$$
v_* = 0.9 \cdot 19.8 = 17.82 \approx 17.8
$$

{% enddetails %}

{% details **Question 5. The recycling robot for any policy** %}

**(a)** Searching with a high battery keeps it high with probability $$\alpha$$. Searching with a low battery works with probability $$\beta$$; otherwise the robot must be rescued, which costs 3.

$$
\begin{aligned}
v(h) = \; & \pi(\text{search} \mid h) \left[ r_s + \gamma \left( \alpha \, v(h) + (1 - \alpha) \, v(l) \right) \right] + \pi(\text{wait} \mid h) \left[ r_w + \gamma \, v(h) \right] \\
v(l) = \; & \pi(\text{search} \mid l) \left[ \beta r_s - 3 (1 - \beta) + \gamma \left( \beta \, v(l) + (1 - \beta) \, v(h) \right) \right] \\
& + \pi(\text{wait} \mid l) \left[ r_w + \gamma \, v(l) \right] + \pi(\text{recharge} \mid l) \, \gamma \, v(h)
\end{aligned}
$$

**(b)** With $$\alpha = 0.8$$, $$\beta = 0.6$$, $$\gamma = 0.9$$, $$r_s = 10$$, $$r_w = 3$$, always searching when high, and waiting or recharging with probability 0.5 when low:

$$
v(h) = 10 + 0.72 \, v(h) + 0.18 \, v(l), \qquad v(l) = 1.5 + 0.45 \, v(l) + 0.45 \, v(h)
$$

The second equation gives $$v(l) = (1.5 + 0.45 \, v(h)) / 0.55$$. Inserted into the first: $$v(h) = 79.04$$ and $$v(l) = 67.40$$. Check: $$10 + 0.72 \cdot 79.04 + 0.18 \cdot 67.40 = 79.04$$.

```python
import numpy as np

A = np.array([[1 - 0.72, -0.18], [-0.45, 1 - 0.45]])
high, low = np.linalg.solve(A, [10, 1.5])
assert round(high, 2) == 79.04 and round(low, 2) == 67.40
```

The general equations also show how good other policies are. Waiting with a low battery is the worst idea (30.0). With these numbers, always searching (77.2) even beats always recharging (76.3) by a little, in spite of the rescues:

{% include figure.liquid path="assets/Projects/rl_exercises/robot_policies.png" alt="Values of the robot for every mix of two actions" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Question 6. Action values** %}

**(a) v from q:** average over the actions of the policy.

$$
v_\pi(s) = \sum_a \pi(a \mid s) \, q_\pi(s, a)
$$

**(b) q from v:** take the action, then follow the policy.

$$
q_\pi(s, a) = \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \, v_\pi(s') \right]
$$

**(c) Bellman equation for q:** start as in the proof for $$v$$, now with a given first action, and insert (a) for the next state.

$$
\begin{aligned}
q_\pi(s, a) &= \mathbb{E}_\pi \left[ R_{t+1} + \gamma \, G_{t+1} \mid S_t = s, A_t = a \right] \\
&= \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \sum_{a'} \pi(a' \mid s') \, q_\pi(s', a') \right]
\end{aligned}
$$

On the 5 × 5 grid all three equations hold up to rounding errors. This is $$q_\pi$$ of the random policy. The average of the four triangles in a cell is the value of that cell. For the center: $$(2.0 + 0.7 + 0.3 - 0.3) / 4 \approx 0.7$$, as in question 4.

{% include figure.liquid path="assets/Projects/rl_exercises/action_values.png" alt="Action values of the random policy on the grid" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

<!-- end answers bellman_equations -->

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

<!-- answers dynamic_programming -->

#### The gambler's problem

A gambler bets on coin flips until they own 100 or nothing. The state is their capital $$s$$, the action is the stake $$a$$, and the value is the chance to reach 100. With heads probability $$p$$:

$$
v(s) = \max_{1 \le a \le \min(s, 100 - s)} \left[ p \, v(s + a) + (1 - p) \, v(s - a) \right], \qquad v(0) = 0, \quad v(100) = 1
$$

{% include video.liquid path="assets/Projects/rl_exercises/gambler_sweeps.mp4" title="Value iteration for the gambler" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

- **Bad coin (0.25 or 0.4): play boldly.** Every extra bet is another chance for the house to win. At 50 the best stake is everything, and the chance to win is exactly $$p$$. From 25, two wins in a row are needed: $$0.4^2 = 0.16$$.
- **Good coin (0.55): always bet 1.** Many small bets let the better odds work. The chance has an exact formula to compare with, and the code matches it:

$$
v(s) = \frac{1 - \rho^s}{1 - \rho^{100}}, \quad \rho = \frac{1 - p}{p}, \qquad v(25) = 0.9934
$$

For the bad coins many stakes are equally good. At 51, for example, betting 49 and betting only the spare 1 have the same value. That is why plots of this problem look different from book to book: each program breaks the ties in its own way. Here all best stakes are drawn:

{% include figure.liquid path="assets/Projects/rl_exercises/gambler.png" alt="Value and all best stakes for three coins" class="img-fluid rounded z-depth-1" zoomable=true %}

#### Answers and proofs: dynamic programming

Click a title to open it. The results were checked with code.

{% details **Question 1. How the best values and the best policy belong together** %}

**(a)** A best policy takes a best action: $$v_*(s) = \max_a q_*(s, a)$$

**(b)** Take action $$a$$, then continue in the best way:

$$
q_*(s, a) = \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \, v_*(s') \right]
$$

**(c)** With $$q_*$$, no model is needed: $$\pi_*(s) = \arg\max_a q_*(s, a)$$

**(d)** With $$v_*$$, the agent must look one step ahead and needs the model $$p$$:

$$
\pi_*(s) = \arg\max_a \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \, v_*(s') \right]
$$

**(e)** Define $$p(s' \mid s, a) = \sum_r p(s', r \mid s, a)$$ and the expected reward $$r(s, a) = \sum_r r \sum_{s'} p(s', r \mid s, a)$$. The sum over $$r$$ then disappears from all four Bellman equations:

$$
\begin{aligned}
v_\pi(s) &= \sum_a \pi(a \mid s) \left[ r(s, a) + \gamma \sum_{s'} p(s' \mid s, a) \, v_\pi(s') \right] \\
v_*(s) &= \max_a \left[ r(s, a) + \gamma \sum_{s'} p(s' \mid s, a) \, v_*(s') \right] \\
q_\pi(s, a) &= r(s, a) + \gamma \sum_{s'} p(s' \mid s, a) \sum_{a'} \pi(a' \mid s') \, q_\pi(s', a') \\
q_*(s, a) &= r(s, a) + \gamma \sum_{s'} p(s' \mid s, a) \max_{a'} q_*(s', a')
\end{aligned}
$$

This is the form the code uses: one array for $$p(s' \mid s, a)$$ and one for $$r(s, a)$$. In a random world with 6 states, (a) to (d) and the last equation of (e) hold up to rounding errors.

{% enddetails %}

{% details **Question 2. Policy and value iteration for action values** %}

**(a) Policy iteration for q:**

1. **Start** with any $$Q(s, a)$$ and any policy $$\pi$$.
2. **Evaluate.** Repeat for all $$s, a$$ until the largest change is small: $$Q(s, a) \leftarrow \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \, Q(s', \pi(s')) \right]$$
3. **Improve.** For all $$s$$, set $$\pi(s) \leftarrow \arg\max_a Q(s, a)$$. Keep the old action if it is equally good.
4. If no action changed, stop: $$Q = q_*$$ and $$\pi = \pi_*$$. Otherwise go back to step 2.

Step 3 needs no model. That is why the learning methods of the later exercises work with $$Q$$ instead of $$V$$.

**(b) Value iteration for q:**

$$
q_{k+1}(s, a) = \sum_{s', r} p(s', r \mid s, a) \left[ r + \gamma \max_{a'} q_k(s', a') \right]
$$

**Why it converges.** Two maxima never differ by more than the largest difference of their entries. So for all $$s, a$$:

$$
\begin{aligned}
\left| q_{k+1}(s, a) - q_*(s, a) \right| &\le \gamma \sum_{s'} p(s' \mid s, a) \, \max_{a'} \left| q_k(s', a') - q_*(s', a') \right| \\
&\le \gamma \max_{s', a'} \left| q_k(s', a') - q_*(s', a') \right|
\end{aligned}
$$

Every sweep shrinks the largest error at least by the factor $$\gamma$$. On the 5 × 5 grid the error follows this limit almost exactly:

{% include figure.liquid path="assets/Projects/rl_exercises/q_iteration.png" alt="Error of value iteration against the proven limit" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Book proof. A greedy step never makes a policy worse** %}

Let $$\pi'$$ be greedy with respect to $$v_\pi$$. In every state its first action is at least as good as following $$\pi$$: $$q_\pi(s, \pi'(s)) = \max_a q_\pi(s, a) \ge v_\pi(s)$$. Apply this inequality again in the next state, and again:

$$
\begin{aligned}
v_\pi(s) &\le q_\pi(s, \pi'(s)) = \mathbb{E}_{\pi'} \left[ R_{t+1} + \gamma \, v_\pi(S_{t+1}) \mid S_t = s \right] \\
&\le \mathbb{E}_{\pi'} \left[ R_{t+1} + \gamma R_{t+2} + \gamma^2 v_\pi(S_{t+2}) \mid S_t = s \right] \\
&\le \dots \le \mathbb{E}_{\pi'} \left[ R_{t+1} + \gamma R_{t+2} + \gamma^2 R_{t+3} + \dots \mid S_t = s \right] = v_{\pi'}(s)
\end{aligned}
$$

For $$\gamma < 1$$ the leftover term $$\gamma^n v_\pi(S_{t+n})$$ goes to 0. If the greedy step changes no value, then $$v_\pi(s) = \max_a q_\pi(s, a)$$, which is the Bellman equation of the best policy. There are only finitely many fixed policies, so policy iteration must end, and it ends at the best one.

On the grid the random policy becomes the best one in two greedy steps, and no state ever loses value:

{% include figure.liquid path="assets/Projects/rl_exercises/improvement.png" alt="Values of all 25 states during policy iteration" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Question 3. Policy iteration by hand** %}

Each step costs 1 in $$x$$ and 2 in $$y$$. Action $$b$$ moves to the other state with probability 0.8. Action $$c$$ ends the game with probability 0.1. Otherwise the agent stays.

**(a) Without computing.** Only $$c$$ can end the game, and that takes 10 tries on average. Waiting is cheaper in $$x$$, so $$c$$ should be best there. In $$y$$ it should pay to walk to $$x$$ first, which takes only 1.25 tries on average.

**(b) Step by step**, starting with $$c$$ in both states and without discount.

_Evaluate (c, c):_ $$v(x) = -1 + 0.9 \, v(x)$$, so $$v(x) = -10$$. In the same way $$v(y) = -2 + 0.9 \, v(y)$$, so $$v(y) = -20$$.

_Improve:_

- $$x$$: $$b$$ gives $$-1 + 0.8 \cdot (-20) + 0.2 \cdot (-10) = -19$$ and $$c$$ gives −10. Keep $$c$$.
- $$y$$: $$b$$ gives $$-2 + 0.8 \cdot (-10) + 0.2 \cdot (-20) = -14$$ and $$c$$ gives −20. Change to $$b$$.

_Evaluate (c, b):_ $$v(x) = -10$$ and $$v(y) = -2 + 0.8 \cdot (-10) + 0.2 \, v(y)$$, so $$v(y) = -12.5$$.

_Improve:_

- $$x$$: $$b$$ gives $$-1 + 0.8 \cdot (-12.5) + 0.2 \cdot (-10) = -13$$, $$c$$ gives −10. Keep $$c$$.
- $$y$$: $$b$$ gives −12.5, $$c$$ gives $$-2 + 0.9 \cdot (-12.5) = -13.25$$. Keep $$b$$.

Nothing changed, so the best policy is **c in x and b in y**, with $$v(x) = -10$$ and $$v(y) = -12.5$$.

**(c) Starting with b in both states.** The agent walks between $$x$$ and $$y$$ forever and pays every time. The equations have no solution:

$$
0.8 \, v(x) - 0.8 \, v(y) = -1, \qquad 0.8 \, v(y) - 0.8 \, v(x) = -2
$$

Their sum says $$0 = -3$$. Policy evaluation runs forever, and the values fall without limit.

_Does discounting help?_ Yes. With $$\gamma < 1$$ all values are finite, and policy iteration finds the best policy from this start too.

_Does the best policy depend on γ?_ Not here. For the policy (c, b):

$$
v(x) = \frac{-1}{1 - 0.9 \gamma}, \qquad v(y) = \frac{-(2 - \gamma)}{(1 - 0.9 \gamma)(1 - 0.2 \gamma)}
$$

The advantage of its actions over the other ones is

$$
\text{in } x: \; \gamma \, \frac{0.9 - 0.66 \gamma}{(1 - 0.9 \gamma)(1 - 0.2 \gamma)} > 0, \qquad \text{in } y: \; \gamma \, \frac{0.6 - 0.54 \gamma}{(1 - 0.9 \gamma)(1 - 0.2 \gamma)} > 0
$$

Both are positive for every $$0 < \gamma \le 1$$, so no action ever changes. Only the trivial case $$\gamma = 0$$ is a tie, because then the future does not count.

```python
import numpy as np

P = np.array([[[0.2, 0.8], [0.9, 0]], [[0.8, 0.2], [0, 0.9]]])  # state, action (b, c), next state
R = np.array([[-1, -1], [-2, -2]])
for g in np.linspace(0.01, 1, 100):
    v = np.linalg.solve(np.eye(2) - g * P[[0, 1], [1, 0]], [-1, -2])  # policy c in x, b in y
    q = R + g * P @ v
    bottom = (1 - 0.9 * g) * (1 - 0.2 * g)
    assert np.isclose(q[0, 1] - q[0, 0], g * (0.9 - 0.66 * g) / bottom)
    assert np.isclose(q[1, 0] - q[1, 1], g * (0.6 - 0.54 * g) / bottom)
```

{% include figure.liquid path="assets/Projects/rl_exercises/never_ends.png" alt="The endless policy, and the advantage of the best policy for every discount" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

<!-- end answers dynamic_programming -->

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

<!-- answers monte_carlo -->

#### Ordinary or weighted importance sampling?

How good is a policy, if you only have games that somebody else played? Importance sampling weights each return with the ratio $$\rho$$: how likely the game is under the policy you care about, divided by how likely it was under the policy that played it. The _ordinary_ method divides the sum by the number of games, the _weighted_ one by the sum of the ratios.

{% include figure.liquid path="assets/Projects/rl_exercises/importance_sampling.png" alt="Ordinary and weighted importance sampling in two examples" class="img-fluid rounded z-depth-1" zoomable=true %}

- **Left:** one blackjack state with the exact value −0.277, learned from random play. After 10 games the squared error of the weighted method is 0.58 instead of 1.06. After thousands of games both are fine.
- **Middle:** a tiny example where the ordinary method fails. Even after 2 million episodes, the ten runs lie between 0.75 and 1.42, and sudden jumps still happen. The weighted method gives exactly 1 after the first win.
- **Right:** the reason, which is proven below. Long games are rare, but their ratios grow faster than their probability shrinks.

#### Answers and proofs: Monte Carlo

Click a title to open it. The results were checked with code.

{% details **Question 1. First visit or every visit?** %}

**(a) Blackjack:** no difference. Each card either raises the sum or turns the ace from 11 into 1, so no state can occur twice in a game. First visits and all visits are the same.

**(b) One state, 10 steps, +1 per step:** the first visit is followed by the return 10, so the first-visit estimate is **10**. The ten visits are followed by the returns 10, 9, …, 1, so the every-visit estimate is their average, **5.5**.

{% enddetails %}

{% details **Question 4. Weighted averages for off-policy learning** %}

**(a) The update.** With weights $$W_k$$ and their sum $$C_n = C_{n-1} + W_n$$, take the last return out of the sum, as in the proof for the plain average:

$$
\begin{aligned}
V_{n+1} = \frac{\sum_{k=1}^{n} W_k G_k}{C_n} &= \frac{W_n G_n + C_{n-1} V_n}{C_n} \\
&= \frac{W_n G_n + (C_n - W_n) V_n}{C_n} = V_n + \frac{W_n}{C_n} \left( G_n - V_n \right)
\end{aligned}
$$

**(b) Why does W use 1/b instead of π/b?** In control, the target policy $$\pi$$ is greedy, so it takes one action with probability 1. The algorithm leaves the loop as soon as the action taken was not the greedy one. Whenever $$W$$ is updated, $$\pi(A_t \mid S_t) = 1$$, and so $$\pi / b = 1 / b$$. In the racetrack code the random driver has 9 actions, which gives the factor 9.

{% enddetails %}

{% details **Book proof. Importance sampling is correct on average, but its variance can be infinite** %}

**Correct on average.** The world's own probabilities appear in both policies and cancel in the ratio $$\rho = \prod_k \pi(A_k \mid S_k) / b(A_k \mid S_k)$$. What remains is $$P_b(\text{game}) \cdot \rho = P_\pi(\text{game})$$, so

$$
\mathbb{E}_b [\rho \, G] = \sum_{\text{games}} P_b(\text{game}) \, \rho \, G = \sum_{\text{games}} P_\pi(\text{game}) \, G = v_\pi(s)
$$

The weighted method is biased at first (after one game it simply returns that game's result), but its weights can never exceed 1.

**Infinite variance.** One state with two actions. _End_ stops with reward 0. _Back_ returns to the state with probability 0.9 and wins 1 with probability 0.1. The target policy always goes back, so its value is 1. The games were played at random. A win after $$k$$ steps has the probability $$0.5^k \cdot 0.9^{k-1} \cdot 0.1$$ and the ratio $$2^k$$:

$$
\mathbb{E}[\rho G] = \sum_{k=1}^{\infty} 0.1 \cdot 0.9^{k-1} = 1, \qquad
\mathbb{E}[(\rho G)^2] = \sum_{k=1}^{\infty} 0.5^k \cdot 0.9^{k-1} \cdot 0.1 \cdot 4^k = 0.2 \sum_{k=1}^{\infty} 1.8^{k-1} = \infty
$$

The average is right, but the mean square grows without limit.

```python
import numpy as np

k = np.arange(1, 400)
chance, ratio = 0.5 ** k * 0.9 ** (k - 1) * 0.1, 2.0 ** k
assert np.isclose((chance * ratio).sum(), 1)  # correct on average
assert (chance * ratio ** 2).sum() > 1e90  # and still growing
```

{% enddetails %}

{% details **Book proof. ε-greedy improvement never makes an ε-soft policy worse** %}

Monte Carlo control without exploring starts needs a policy that keeps exploring. An _ε-soft_ policy gives each of the $$m$$ actions at least the probability $$\varepsilon / m$$. Let $$\pi$$ be one, and let $$\pi'$$ be ε-greedy with respect to $$q_\pi$$. The first action of $$\pi'$$ is worth

$$
\sum_a \pi'(a \mid s) \, q_\pi(s, a) = \frac{\varepsilon}{m} \sum_a q_\pi(s, a) + (1 - \varepsilon) \max_a q_\pi(s, a)
$$

A maximum is at least as large as any weighted average. Choose the weights $$w_a = \frac{\pi(a \mid s) - \varepsilon / m}{1 - \varepsilon}$$. They are not negative, because $$\pi$$ is ε-soft, and they sum to 1:

$$
\ge \frac{\varepsilon}{m} \sum_a q_\pi(s, a) + (1 - \varepsilon) \sum_a \frac{\pi(a \mid s) - \varepsilon / m}{1 - \varepsilon} \, q_\pi(s, a) = \sum_a \pi(a \mid s) \, q_\pi(s, a) = v_\pi(s)
$$

As in the proof of exercise 3, repeating this in every later state gives $$v_{\pi'}(s) \ge v_\pi(s)$$. The result is the best policy _among the ε-soft ones_, not the best of all. With ε = 0 the proof still holds, but then the agent no longer tries all actions, so it never learns the values it needs. That is why ε = 0 fails in Four Rooms.

{% enddetails %}

<!-- end answers monte_carlo -->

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

<!-- answers temporal_difference -->

#### Cliff walking

Every step costs 1, and falling off the cliff costs 100 and leads back to the start. The shortest path, 13 steps, runs right along the edge.

{% include figure.liquid path="assets/Projects/rl_exercises/cliff_paths.png" alt="Where SARSA and Q-learning walk" class="img-fluid rounded z-depth-1" zoomable=true %}

Q-learning learns the shortest path. But with ε = 0.1 it also takes random steps there, and falls. SARSA learns the value of what it really does, random steps included, so it prefers the safe way along the top.

{% include figure.liquid path="assets/Projects/rl_exercises/cliff.png" alt="Reward of three methods on the cliff" class="img-fluid rounded z-depth-1" zoomable=true %}

- With exploration all the time, Q-learning collects −50 per episode, SARSA −26 and Expected SARSA −21, although only Q-learning knows the best path.
- If ε shrinks over time, all three come close to the best possible −13.
- On the right, SARSA gets worse with large step sizes, because its target depends on one random next action. Expected SARSA averages over the actions and works for every step size.

#### Answers and proofs: temporal differences

Click a title to open it. The results were checked with code.

{% details **Question 1. When is Monte Carlo better than TD?** %}

When the state does not tell the whole story. TD copies the value of the next state, and this is only right if the future depends on nothing but that state.

_Example:_ a corridor is entered through a red or a blue door. Red leads to +1 at the end and blue to −1, but inside the corridor the agent cannot see which door it took. All corridor states get the value 0. TD passes this 0 back to both doors and never learns the difference. Monte Carlo uses the real returns and gives the red door +1 and the blue door −1.

Monte Carlo also does not suffer from bad starting values, because its target contains no estimates.

{% enddetails %}

{% details **Question 2. Q-learning and SARSA** %}

**(a) Why is Q-learning off-policy?** Its target uses $$\max_a Q(S', a)$$, the value of the _greedy_ policy, while the agent really follows another one, such as ε-greedy. It learns about one policy while acting with another.

**(b) Are they the same if all actions are greedy?** The targets are the same, because the greedy next action has the value $$\max_a Q(S', a)$$. But the algorithms can still differ. SARSA chooses the next action _before_ the update and sticks to it. Q-learning chooses it _after_ the update. If the update changed the values of the state the agent is now in (for example after bumping into a wall, where $$S' = S$$), the best action may have changed.

{% enddetails %}

{% details **Question 3. TD and Monte Carlo on the random walk** %}

Five states in a row, +1 for leaving on the right, 0 on the left. The true values are 1/6 to 5/6.

{% include figure.liquid path="assets/Projects/rl_exercises/random_walk.png" alt="Errors of TD and Monte Carlo on the random walk" class="img-fluid rounded z-depth-1" zoomable=true %}

**(a) Would other step sizes change the conclusion?** No. In the middle graph, the best Monte Carlo step size leaves an error of about 0.09 after 100 walks, and TD gets down to about 0.04. After 10 walks the gap is even larger. A smaller step size ends more accurately but takes longer, for both methods. No fixed value turns the result around.

**(b) Why does the error of TD go down and then up again?** With a constant step size the values never settle. They keep following the last few walks, and a larger α means more of this noise. The starting values matter too: 0.5 everywhere is already right for the middle state and close for its neighbors. Early walks remove the large errors at the ends, and later the noise spreads to all states. With worse starting values the error would mostly fall until it reaches the same noise level.

{% enddetails %}

{% details **Book proof. What batch TD and batch Monte Carlo converge to** %}

Present the same walks again and again, and change the values only after each full pass. The values stop changing when all updates of a state cancel.

**Monte Carlo:** $$\sum_t (G_t - V(s)) = 0$$ over all visits of $$s$$. So $$V(s)$$ is the average observed return, which has the smallest squared error _on these walks_.

**TD(0):** $$\sum_t (R_{t+1} + \gamma V(S_{t+1}) - V(s)) = 0$$ over the $$N(s)$$ visits. Divide by $$N(s)$$ and sort by the next state:

$$
V(s) = \hat r(s) + \gamma \sum_{s'} \hat p(s' \mid s) \, V(s')
$$

Here $$\hat r(s)$$ is the observed average reward and $$\hat p(s' \mid s)$$ the observed share of moves to $$s'$$. This is the Bellman equation of the world that the data suggests. TD therefore finds the exact values of the most likely model, which usually predicts _new_ walks better. After 100 walks its error is 0.038, against 0.059 for Monte Carlo (right graph above).

_The book's example:_ state A was seen once, followed by B with reward 0, and that episode returned 0. B was followed by 1 in 6 of 8 cases. Monte Carlo says $$V(A) = 0$$. TD says $$V(A) = V(B) = 3/4$$.

```python
episodes = [[("A", 0), ("B", 0)]] + [[("B", 1)]] * 6 + [[("B", 0)]]
v = {"A": 0.0, "B": 0.0}
for _ in range(5000):
    change = {"A": 0.0, "B": 0.0}
    for episode in episodes:
        for i, (s, r) in enumerate(episode):
            ahead = v[episode[i + 1][0]] if i + 1 < len(episode) else 0
            change[s] += r + ahead - v[s]
    v = {s: v[s] + 0.02 * change[s] for s in v}
assert abs(v["A"] - 0.75) < 1e-6 and abs(v["B"] - 0.75) < 1e-6
```

{% enddetails %}

{% details **Question 5c. Bias and variance while the policy changes** %}

_A hypothesis, not an experiment._ In control, the policy improves from episode to episode, so old returns come from worse policies. The true value moves, and both methods run behind it. Monte Carlo keeps its high variance, and its average now contains old policies too. TD gets an extra bias, because its estimates describe the earlier policy, but it adapts faster through the next state. Both histograms would move over time, and the bias of TD would not disappear until the policy stops changing.

{% enddetails %}

<!-- end answers temporal_difference -->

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

<!-- answers planning -->

#### Prioritized sweeping

Dyna-Q repeats random old steps. Most of these updates change nothing, because the values around them have not changed. Prioritized sweeping keeps a list of the updates with the largest errors, does the most urgent one first, and then checks the cells that lead there. The values spread backwards from the goal.

{% include video.liquid path="assets/Projects/rl_exercises/sweeping.mp4" title="Values of Dyna-Q and prioritized sweeping after the same number of updates" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

{% include figure.liquid path="assets/Projects/rl_exercises/prioritized_sweeping.png" alt="Updates until a good path is found" class="img-fluid rounded z-depth-1" zoomable=true %}

- **With a known map**, it needs 12 times fewer updates in the smallest maze and 37 times fewer in the largest. The advantage grows with the maze.
- **While exploring**, it needs 35 to 78 times fewer.
- **The catch:** in 22 of 120 runs it never found a path within 10% of the shortest one, against 3 of 120 for Dyna-Q. In the small maze it settled on 16 moves instead of 14. It plans so well with what it knows that it stops looking for something better. Fast planning does not replace exploration.

#### Answers and proofs: planning

Click a title to open it. The results were checked with code.

{% details **Question 1. Planning against n-step returns** %}

**(a) Could an n-step method do as well as Dyna?** Hardly. A long n spreads the first reward over the whole path at once, so it clearly beats one-step learning in the second episode. But it uses every real step only once and only along the path that was walked. Dyna uses all remembered steps again, joins pieces of different episodes into new paths, and keeps improving between real steps.

**(b) n-step returns inside the planning step?** Possible: start in a remembered pair and let the model produce $$n$$ steps in a row.

- _For it:_ the values spread faster, and the target depends less on wrong estimates.
- _Against it:_ each update costs $$n$$ model steps. Errors of the model add up along the way. The simulated actions must come from the current policy (otherwise importance sampling is needed), and the model must know these actions. In a random world the variance grows with $$n$$.

{% enddetails %}

{% details **Question 2a. Pseudocode of Dyna-Q+** %}

With the two suggestions of the footnote: untried actions may be planned too, and the model assumes that they lead back to the same state with reward 0.

```text
Q(s, a) = 0,  last(s, a) = 0,  Model(s, a) = (0, s)  for all s, a
time = 0
repeat forever:
    S = current state,  A = ε-greedy(S, Q)
    take A, observe R and S'
    time = time + 1
    Q(S, A) += α [R + γ max Q(S', ·) − Q(S, A)]
    Model(S, A) = (R, S'),  last(S, A) = time
    repeat n times:
        s = random visited state,  a = random action (tried or not)
        (r, s') = Model(s, a)
        bonus = κ √(time − last(s, a))
        Q(s, a) += α [r + bonus + γ max Q(s', ·) − Q(s, a)]
```

{% enddetails %}

{% details **Question 3. Bonus in the reward or in the choice of action?** %}

**In the reward (Dyna-Q+).** The bonus becomes part of $$Q$$, and planning passes it on to earlier states. The agent makes _plans_ to reach places it has not seen for a long time, even far away.

- _For it:_ deep, directed exploration.
- _Against it:_ $$Q$$ no longer estimates the real reward, and the agent keeps making detours even when nothing changes.

**In the choice of action, as in UCB:** take $$\arg\max_a \left[ Q(S, a) + \kappa \sqrt{\tau(S, a)} \right]$$.

- _For it:_ $$Q$$ stays a clean estimate, and the bonus reacts immediately, without planning.
- _Against it:_ it only acts where the agent already is. A neglected action ten steps away attracts nobody, so a shortcut far from the usual path may stay unseen for very long.

With one state, as in a bandit, this difference does not exist, which is why UCB works well there. These are predictions, as the question asks. The experiment from the book is not done yet.

{% enddetails %}

{% details **Question 4a. Dyna-Q for a random world** %}

Store _all_ outcomes of each state and action, and let planning draw one of them at random. An outcome that happened in 30% of the cases is then drawn in 30% of the planning steps, so the planned updates have the right average. Storing only the last outcome would treat one lucky gust of wind as a law of nature.

{% enddetails %}

<!-- end answers planning -->

<!-- answers eligibility_traces -->

### Beyond the course: eligibility traces

**Task:** find the best mix between learning from the next step and learning from the whole episode. This is chapter 7 of the book, which the course sheets only touch.

TD(0) looks one step ahead and Monte Carlo waits for the end. An n-step return looks $$n$$ steps ahead and then uses the estimate:

$$
G_{t:t+n} = R_{t+1} + \gamma R_{t+2} + \dots + \gamma^{n-1} R_{t+n} + \gamma^n V(S_{t+n})
$$

TD(λ) mixes all of them with a weight that shrinks by λ for each further step. It does so without waiting, with a _trace_ for each state: a memory of how recently the state was visited. Every error is shared among all states in proportion to their traces.

{% include video.liquid path="assets/Projects/rl_exercises/traces.mp4" title="One walk with TD(0) and TD(0.9)" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

At the end of this walk, TD(0) changes a single state. TD(0.9) passes the reward back along the whole way.

{% include figure.liquid path="assets/Projects/rl_exercises/random_walk_traces.png" alt="Error of six methods for all step sizes" class="img-fluid rounded z-depth-1" zoomable=true %}

Random walk with 19 states, 100 repetitions, orange dot: best setting. **The best choice is always in the middle**, here n = 4, or λ between 0.8 and 0.9. Neither TD(0) (n = 1) nor Monte Carlo (λ = 1) wins. Updating during the walk is clearly better than waiting for its end (0.33), and replacing traces are the best here (0.246).

{% include figure.liquid path="assets/Projects/rl_exercises/sarsa_lambda.png" alt="Sarsa(λ) on the windy grid" class="img-fluid rounded z-depth-1" zoomable=true %}

The same idea for control, Sarsa(λ), on the windy grid of exercise 5: with λ = 0.8 the first 50 episodes take 55 steps on average instead of 80. Accumulating traces explode if λ and the step size are both large (middle). Replacing traces do not.

#### Answers and proofs: traces

Click a title to open it. The results were checked with code.

{% details **Three kinds of traces** %}

All traces fade by $$\gamma \lambda$$ in each step. They differ in what a new visit does:

| Trace        | On a visit                          | Effect                                 |
| ------------ | ----------------------------------- | -------------------------------------- |
| Accumulating | $$E \leftarrow E + 1$$              | can grow above 1, unstable for large α |
| Dutch        | $$E \leftarrow (1 - \alpha) E + 1$$ | in between                             |
| Replacing    | $$E \leftarrow 1$$                  | never above 1                          |

{% include figure.liquid path="assets/Projects/rl_exercises/trace_kinds.png" alt="The three kinds of traces" class="img-fluid rounded z-depth-1" zoomable=true %}

{% enddetails %}

{% details **Proof. Looking further ahead shrinks the error** %}

Let $$V$$ be any estimate and compare the _expected_ n-step return with the true value. The first $$n$$ rewards are the same in both and cancel:

$$
\begin{aligned}
\left| \mathbb{E}_\pi [G_{t:t+n} \mid S_t = s] - v_\pi(s) \right|
&= \gamma^n \left| \mathbb{E}_\pi [V(S_{t+n}) - v_\pi(S_{t+n}) \mid S_t = s] \right| \\
&\le \gamma^n \max_{s'} \left| V(s') - v_\pi(s') \right|
\end{aligned}
$$

So the bias shrinks at least by $$\gamma^n$$. The price is variance: more random rewards enter the sum. This is why the middle wins.

{% enddetails %}

{% details **Proof. The λ-return is a sum of TD errors** %}

The λ-return is $$G_t^\lambda = (1 - \lambda) \sum_{n=1}^{\infty} \lambda^{n-1} G_{t:t+n}$$. After the end of the episode all n-step returns equal $$G_t$$. The weights sum to 1, because $$(1 - \lambda)(1 + \lambda + \lambda^2 + \dots) = 1$$.

**1. Recursion.** Every n-step return starts with $$R_{t+1}$$. What follows is $$V(S_{t+1})$$ with weight $$1 - \lambda$$, and otherwise the λ-return of the next step:

$$
G_t^\lambda = R_{t+1} + \gamma \left[ (1 - \lambda) V(S_{t+1}) + \lambda \, G_{t+1}^\lambda \right]
$$

**2. Subtract $$V(S_t)$$** and use the TD error $$\delta_t = R_{t+1} + \gamma V(S_{t+1}) - V(S_t)$$:

$$
G_t^\lambda - V(S_t) = \delta_t + \gamma \lambda \left( G_{t+1}^\lambda - V(S_{t+1}) \right) = \sum_{k=t}^{T-1} (\gamma \lambda)^{k-t} \, \delta_k
$$

This holds while $$V$$ stays fixed. **PPO uses exactly this formula** for its advantages (GAE). Its λ = 0.95 is the λ of this chapter.

{% enddetails %}

{% details **Proof. Forward view and backward view agree** %}

The _forward view_ moves each visited state towards its λ-return. That needs the future. The _backward view_ uses only the current error and the traces. With accumulating traces, and if $$V$$ changes only after the episode, both give the same total change of each state $$s$$.

Sum the forward updates with the formula above, then swap the two sums:

$$
\sum_{t} \alpha \, \mathbb{1}_{S_t = s} \sum_{k \ge t} (\gamma \lambda)^{k-t} \delta_k
= \sum_{k} \alpha \, \delta_k \underbrace{\sum_{t \le k} (\gamma \lambda)^{k-t} \, \mathbb{1}_{S_t = s}}_{E_k(s)}
$$

The inner sum on the right is the accumulating trace: it grows by 1 at each visit and fades by $$\gamma \lambda$$ in each step. Each visited state looks forward, or each error looks back: it is the same sum.

```python
import numpy as np

rng = np.random.default_rng(0)
path, rewards, v = rng.integers(0, 5, 30), rng.normal(size=29), rng.normal(size=5)
gamma, lam, alpha = 0.9, 0.8, 0.1
forward, backward, g, e = np.zeros(5), np.zeros(5), v[path[-1]], np.zeros(5)
for t in reversed(range(29)):  # λ-returns, computed from the end
    g = rewards[t] + gamma * ((1 - lam) * v[path[t + 1]] + lam * g)
    forward[path[t]] += alpha * (g - v[path[t]])
for t in range(29):  # traces, computed from the start
    e *= gamma * lam
    e[path[t]] += 1
    backward += alpha * (rewards[t] + gamma * v[path[t + 1]] - v[path[t]]) * e
assert np.allclose(forward, backward)
```

On a walk of 384 steps the largest difference is below $$10^{-14}$$:

{% include figure.liquid path="assets/Projects/rl_exercises/both_views.png" alt="Changes of both views after one walk" class="img-fluid rounded z-depth-1" zoomable=true %}

If the values change _during_ the episode, the two views agree only roughly. _True online TD(λ)_ (dutch traces and a small correction) makes the agreement exact again. A test compares it with the slow definition, which repeats the whole episode after every step.

{% enddetails %}

<!-- end answers eligibility_traces -->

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

<!-- answers function_approximation -->

#### Mountain car with tile coding

The car's engine is too weak to drive up the hill. It must first go backwards to gain speed. Position and speed are continuous, so a table is impossible. _Tile coding_ lays 8 shifted grids over the two numbers. A state is described by the 8 tiles it falls into, and its value is the sum of 8 weights. Close states share many tiles and learn from each other:

{% include figure.liquid path="assets/Projects/rl_exercises/tile_coding.png" alt="Shifted grids, and which points share tiles" class="img-fluid rounded z-depth-1" zoomable=true %}

{% include video.liquid path="assets/Projects/rl_exercises/mountain_car_drive.mp4" title="The car with full throttle and after training" class="img-fluid rounded z-depth-1" controls=true autoplay=true loop=true muted=true %}

Every step costs 1, and the trained car needs 105 steps from the bottom. Full throttle alone never gets there.

{% include figure.liquid path="assets/Projects/rl_exercises/mountain_car.png" alt="Learning curves and the effect of λ" class="img-fluid rounded z-depth-1" zoomable=true %}

With α = 0.5/8 the first episode takes about 1,460 steps, and after 450 episodes it takes about 118. Traces help here too: over the first 50 episodes, λ = 0.95 needs 188 steps on average and λ = 0 needs 230. λ = 1 is worse (250), and it explodes with large step sizes.

{% include figure.liquid path="assets/Projects/rl_exercises/mountain_car_values.png" alt="Expected number of steps for every position and speed" class="img-fluid rounded z-depth-1" zoomable=true %}

The height shows how many steps the agent still expects. All weights start at 0, which is too optimistic, so unknown places look attractive and the car explores without any random actions. In the end there is a ridge: slow cars in the valley need the longest.

#### Answers and proofs: function approximation

Click a title to open it. The results were checked with code.

{% details **Question 1. Monte Carlo with function approximation** %}

**What would it look like?** Play an episode, compute the return $$G_t$$ of each step, and move the weights towards it: $$w \leftarrow w + \alpha \left[ G_t - \hat q(S_t, A_t, w) \right] \nabla \hat q(S_t, A_t, w)$$.

**Why no pseudocode?** It is n-step SARSA with an $$n$$ longer than every episode, so the general algorithm already contains it.

**On the mountain car?** Badly. It learns nothing until an episode ends, and a policy that cannot reach the top never ends one. The one-step method notices _during_ the first episode that the visited places are worse than expected, and tries others. The closest experiment here is λ = 1, which was the slowest setting at its best step size.

{% enddetails %}

{% details **Question 2. Expected SARSA and Q-learning with function approximation** %}

**(a) Semi-gradient Expected SARSA:**

```text
input: a differentiable function q(s, a, w),  step size α,  ε
start with any weights w (for example 0)
for every episode:
    S = first state
    while S is not the end:
        A = ε-greedy action for q(S, ·, w)
        take A, observe R and S'
        if S' is the end:  target = R
        else:              target = R + γ Σ_a π(a | S') q(S', a, w)      (π: ε-greedy)
        w = w + α [target − q(S, A, w)] ∇q(S, A, w)
        S = S'
```

**(b) For Q-learning** only one line changes: $$\text{target} = R + \gamma \max_a \hat q(S', a, w)$$. This makes it off-policy. Together with function approximation and bootstrapping it can diverge, and DQN in exercise 8 needs extra tricks against that.

{% enddetails %}

{% details **Question 3d. Why is the constant feature needed?** %}

The values are $$\hat q(s, a) = w_a^\top x(s)$$, with a separate weight vector for each action. Without the constant, the features of the start cell are $$[0, 0]$$, so all of its values are 0, _whatever the weights are_. All actions tie there, and the agent leaves the start at random forever. In general, each value plane is forced through 0 at the origin. The constant feature lets it move up and down.

{% enddetails %}

{% details **Book proof. Where the semi-gradient update comes from** %}

Measure the error of the estimate, weighted by how often the states occur: $$\text{VE}(w) = \sum_s \mu(s) \left[ v_\pi(s) - \hat v(s, w) \right]^2$$. For one observed state, go a small step against the gradient:

$$
w \leftarrow w - \tfrac{1}{2} \alpha \nabla \left[ v_\pi(S) - \hat v(S, w) \right]^2 = w + \alpha \left[ v_\pi(S) - \hat v(S, w) \right] \nabla \hat v(S, w)
$$

The true value is unknown, so a target $$U$$ takes its place.

- **Monte Carlo:** $$U = G_t$$ has the right average, so this is real stochastic gradient descent and finds a local minimum.
- **TD:** $$U = R + \gamma \hat v(S', w)$$ also depends on $$w$$, but the update ignores this. Only half of the gradient is used, hence the name _semi-gradient_.

**Linear case:** $$\hat v = w^\top x(s)$$ has the gradient $$x(s)$$. With tile coding, $$x$$ has eight ones, so the update adds $$\alpha \delta$$ to eight weights and changes the estimate by $$8 \alpha \delta$$. This is why the step sizes above are written as 0.5/8: each update removes half of the error.

{% enddetails %}

<!-- end answers function_approximation -->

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

The version without baseline still subtracts the average return of each episode, as the course notebook does, so this compares a simple baseline with a learned one. Both leave out the factor $$\gamma^t$$ from the book (see the first proof below).

With the learned baseline, the return over the last 200 episodes is 0.55 instead of 0.44, and all 10 runs end close together. Both are still below the simple table methods of exercises 4 and 7 (0.70 to 0.72). They need many episodes, and this small network has to describe the whole maze with one smooth policy.

<!-- answers policy_gradients -->

#### Answers and proofs: policy gradients

Click a title to open it. The results were checked with code.

{% details **Question 1. Policy gradients with a discount** %}

**Claim:** for $$J(\theta) = v_\pi(s_0)$$ with discount $$\gamma$$, each REINFORCE step needs the factor $$\gamma^t$$:

$$
\nabla J = \mathbb{E}_\pi \left[ \sum_{t=0}^{T-1} \gamma^t \, G_t \, \nabla \ln \pi(A_t \mid S_t, \theta) \right]
$$

**1. Differentiate the value of a state.** The product rule for $$v_\pi(s) = \sum_a \pi(a \mid s) \, q_\pi(s, a)$$, with $$q_\pi(s, a) = r(s, a) + \gamma \sum_{s'} p(s' \mid s, a) \, v_\pi(s')$$, gives

$$
\nabla v_\pi(s) = \underbrace{\sum_a \nabla \pi(a \mid s) \, q_\pi(s, a)}_{\phi(s)} + \gamma \sum_{s'} P_\pi(s' \mid s) \, \nabla v_\pi(s')
$$

Here $$P_\pi(s' \mid s) = \sum_a \pi(a \mid s) \, p(s' \mid s, a)$$. The same gradient appears again on the right, one step later and multiplied by $$\gamma$$.

**2. Insert it into itself** again and again, from $$s_0$$ on. After $$t$$ steps the factor is $$\gamma^t$$:

$$
\nabla J = \sum_{t=0}^{\infty} \gamma^t \sum_s P(S_t = s) \, \phi(s) = \mathbb{E}_\pi \left[ \sum_{t} \gamma^t \phi(S_t) \right]
$$

**3. Replace the sum over actions by the action taken.** Since $$\nabla \pi = \pi \, \nabla \ln \pi$$,

$$
\phi(S_t) = \sum_a \pi(a \mid S_t) \, q_\pi(S_t, a) \, \nabla \ln \pi(a \mid S_t) = \mathbb{E}_\pi \left[ G_t \, \nabla \ln \pi(A_t \mid S_t) \mid S_t \right]
$$

because $$\mathbb{E}[G_t \mid S_t, A_t] = q_\pi(S_t, A_t)$$. This gives the update $$\theta \leftarrow \theta + \alpha \, \gamma^t \, G_t \, \nabla \ln \pi(A_t \mid S_t, \theta)$$.

**In practice** the factor is usually left out, and the code of this exercise leaves it out too. Then later steps count as much as early ones. That is no longer the exact gradient of $$J$$, but the agent keeps learning in late states, which would otherwise be almost ignored. The snippet checks the theorem on a small random world, and shows that the version without $$\gamma^t$$ really has another direction:

```python
import numpy as np

rng = np.random.default_rng(0)
S, A, g = 4, 3, 0.8
p, r = rng.dirichlet(np.ones(S), (S, A)), rng.normal(size=(S, A))

def policy(theta):
    e = np.exp(theta)
    return e / e.sum(1, keepdims=True)

def value(theta):
    pi = policy(theta)
    return np.linalg.solve(np.eye(S) - g * np.einsum("sa,sat->st", pi, p), (pi * r).sum(1))

theta = rng.normal(size=(S, A))
slope = np.zeros((S, A))
for i in np.ndindex(S, A):  # the gradient, measured
    d = np.zeros((S, A))
    d[i] = 1e-5
    slope[i] = (value(theta + d)[0] - value(theta - d)[0]) / 2e-5
pi, q = policy(theta), r + g * p @ value(theta)
phi = pi * (q - (pi * q).sum(1, keepdims=True))  # sum over b of q(s, b) times the derivative of pi(b | s)
chance, with_factor, without = np.eye(S)[0], 0, 0
for t in range(200):
    with_factor = with_factor + g ** t * chance[:, None] * phi
    without = without + chance[:, None] * phi
    chance = chance @ np.einsum("sa,sat->st", pi, p)
assert np.allclose(with_factor, slope, atol=1e-8)
cosine = (without * slope).sum() / np.linalg.norm(without) / np.linalg.norm(slope)
assert cosine < 0.999
```

{% enddetails %}

{% details **Question 2. The gradient for a softmax policy** %}

The policy is $$\pi(a \mid s) = e^{\theta^\top x(s, a)} / \sum_b e^{\theta^\top x(s, b)}$$. Take the logarithm, then the gradient:

$$
\begin{aligned}
\ln \pi(a \mid s) &= \theta^\top x(s, a) - \ln \sum_b e^{\theta^\top x(s, b)} \\
\nabla \ln \pi(a \mid s) &= x(s, a) - \frac{\sum_b e^{\theta^\top x(s, b)} \, x(s, b)}{\sum_c e^{\theta^\top x(s, c)}} = x(s, a) - \sum_b \pi(b \mid s) \, x(s, b)
\end{aligned}
$$

In words: the features of the action taken, minus the features expected on average. With one weight per action this is the gradient bandit of exercise 1.

{% enddetails %}

{% details **Question 3. The gradient for a Gaussian policy** %}

For continuous actions, $$\pi(a \mid s) = \frac{1}{\sigma \sqrt{2 \pi}} \exp \left( - \frac{(a - \mu)^2}{2 \sigma^2} \right)$$ with the mean $$\mu = \theta_\mu^\top x_\mu(s)$$ and the spread $$\sigma = \exp(\theta_\sigma^\top x_\sigma(s))$$. The logarithm is

$$
\ln \pi(a \mid s) = - \frac{(a - \mu)^2}{2 \sigma^2} - \ln \sigma - \tfrac{1}{2} \ln (2 \pi)
$$

**Mean:** only the first term depends on $$\mu$$, and $$\nabla \mu = x_\mu(s)$$:

$$
\nabla \ln \pi(a \mid s, \theta_\mu) = \frac{a - \mu}{\sigma^2} \, x_\mu(s)
$$

**Spread:** $$\nabla \sigma = \sigma \, x_\sigma(s)$$, so

$$
\nabla \ln \pi(a \mid s, \theta_\sigma) = \left( \frac{(a - \mu)^2}{\sigma^3} - \frac{1}{\sigma} \right) \sigma \, x_\sigma(s) = \left( \frac{(a - \mu)^2}{\sigma^2} - 1 \right) x_\sigma(s)
$$

In words: if an action far from the mean was good, the spread grows. If one close to the mean was good, it shrinks.

```python
import numpy as np

rng = np.random.default_rng(0)
m, s, xm, xs, a = *rng.normal(size=(4, 3)), 0.7

def log_policy(m, s):
    mu, sigma = m @ xm, np.exp(s @ xs)
    return -(a - mu) ** 2 / (2 * sigma ** 2) - np.log(sigma)

mu, sigma, steps = m @ xm, np.exp(s @ xs), 1e-6 * np.eye(3)
slope_m = [(log_policy(m + d, s) - log_policy(m - d, s)) / 2e-6 for d in steps]
slope_s = [(log_policy(m, s + d) - log_policy(m, s - d)) / 2e-6 for d in steps]
assert np.allclose(slope_m, (a - mu) / sigma ** 2 * xm, rtol=1e-5)
assert np.allclose(slope_s, ((a - mu) ** 2 / sigma ** 2 - 1) * xs, rtol=1e-5)
```

{% enddetails %}

<!-- end answers policy_gradients -->

<!-- answers average_reward -->

### Beyond the course: average reward

**Task:** learn in a task that never ends, without a discount. This is a topic from the last chapters of the book.

Ten servers and an endless queue. Each customer pays 1, 2, 4 or 8, and a busy server becomes free with probability 0.06 per step. Is it worth giving the last free server to somebody who pays 2? There is no end and no reason to discount, so the goal is the **average reward per step**, $$\bar r$$. Values now say how much better than average a situation is:

$$
v(s) = \mathbb{E} \left[ \sum_{k=1}^{\infty} \left( R_{t+k} - \bar r \right) \Big| \, S_t = s \right]
$$

{% include figure.liquid path="assets/Projects/rl_exercises/queue.png" alt="Learned average reward, the exact best policy and a learned one" class="img-fluid rounded z-depth-1" zoomable=true %}

| Policy                                   | Average reward |
| ---------------------------------------- | -------------- |
| Exact best                               | 2.748          |
| Learned by R-learning, four of five runs | 2.738 to 2.747 |
| Learned by differential SARSA, five runs | 2.734 to 2.746 |
| Accept everyone                          | 2.181          |
| Accept only those who pay 8              | 1.995          |

Both methods learn the rule _be picky when few servers are free_. Differential SARSA estimates a lower average, because it counts the random actions it really takes.

**One learned policy earns 0.** In its table, the state with ten free servers says "reject everyone". That state almost never occurs in training, so its values were never learned. But once the queue gets there, the agent rejects customers forever. Few errors in training do not mean that rare states are safe.

{% include figure.liquid path="assets/Projects/rl_exercises/values.png" alt="Exact differential values" class="img-fluid rounded z-depth-1" zoomable=true %}

_About the numbers:_ the draft book says that half of the customers pay 8, but reports an average of about 2.73. With that mix the exact best is 3.73, and with four equally frequent customers it is 2.75. The equal mix is used here.

#### Answers and proofs: average reward

Click a title to open it. The results were checked with code.

{% details **Proof. The Bellman equation without a discount** %}

Write the differential return as $$G_t = (R_{t+1} - \bar r) + G_{t+1}$$ and take the average, exactly as in exercise 2:

$$
v_\pi(s) = \sum_a \pi(a \mid s) \sum_{s', r} p(s', r \mid s, a) \left[ r - \bar r_\pi + v_\pi(s') \right]
$$

The discount is gone, and $$\bar r$$ keeps the sum finite. Adding the same number to all values changes nothing in this equation, so only differences between values have a meaning. This gives the TD error

$$
\delta = R - \bar R + \max_a Q(S', a) - Q(S, A)
$$

R-learning uses it twice: $$Q(S, A) \leftarrow Q(S, A) + \alpha \delta$$, and $$\bar R \leftarrow \bar R + \beta \delta$$ whenever the action taken was a best one.

{% enddetails %}

{% details **Book exercise 11.1. An on-policy method for tasks that never end** %}

Use the action that is really taken next, as in SARSA, and update the average in _every_ step:

$$
\delta = R - \bar R + Q(S', A') - Q(S, A), \qquad Q(S, A) \leftarrow Q(S, A) + \alpha \delta, \qquad \bar R \leftarrow \bar R + \beta \delta
$$

This is _differential SARSA_, the orange line in the graph above. It learns the average reward of the policy it follows, exploration included.

{% enddetails %}

<!-- end answers average_reward -->

## What I take from it

- **Exploration decides a lot.** The same algorithm fails or works in Four Rooms depending on ε alone.
- **Simple can win.** In a maze with 104 cells, a table learns in 100 episodes what the policy network has not reached after 2,000.
- **Reuse experience.** Planning in Dyna-Q and the memory of DQN are the same idea: learn more than once from every real step.
