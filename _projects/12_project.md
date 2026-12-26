---
layout: page
title: Inside a convolutional network
description: What each layer of two trained networks sees in handwritten digits and small photos, and how gradient descent got them there
img: assets/Projects/CNN/mnist_first_layer.png
tags: formatting math
importance: 3
category: work
anim: mnist
animations: true
---

I trained two convolutional neural networks (CNNs) in PyTorch, for a deep learning course at Northeastern University. One reads handwritten digits (MNIST), the other recognizes ten kinds of objects in small color photos (CIFAR-10). This page opens them up: what a convolution does, what every layer passes on, and how training finds the weights.

|                             | MNIST          | CIFAR-10                          |
| --------------------------- | -------------- | --------------------------------- |
| Images                      | 28 × 28, gray  | 32 × 32, color                    |
| Network                     | 2 convolutions | 8 convolutions, 2 residual blocks |
| Weights to learn            | 454,922        | 6,539,082                         |
| Right on 10,000 test images | **99.01%**     | **81.68%**                        |

## What a convolution does

A filter is a small grid of 5 × 5 weights. It slides over the image. At every position, the 25 pixels under it are multiplied by the 25 weights and added up, and the sum becomes one pixel of the output.

{% include animation.liquid scene="convolution" label="A trained 5 by 5 filter slides over a handwritten 3. At each position the pixels under it are multiplied by the filter and summed into one output pixel" legend="blue:Positive|orange:Negative" %}

<div class="caption">
  A filter from the first layer of the trained MNIST network, at work on a test image. It is quick over the empty rows and slow across one row of the digit.
</div>

For the output pixel at row $$r$$ and column $$c$$, with the image $$x$$, the filter $$w$$ and one extra number, the bias $$b$$:

$$
z_{r,c} = b + \sum_{i=1}^{5} \sum_{j=1}^{5} w_{i,j} \; x_{r+i-3,\, c+j-3}
$$

The same 25 weights are used everywhere in the image. An edge is therefore found wherever it is, and the first layer needs few weights: 32 filters with 25 weights and a bias each make 832.

## What the first layer sees

Nobody chose the numbers in the filters. They started random, and training shaped them.

<div class="row justify-content-center">
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/mnist_filters.png" title="The 32 first-layer filters of the MNIST network" alt="The 32 first-layer filters of the MNIST network" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/mnist_first_layer.png" title="Output of the 32 filters for a handwritten 3" alt="Output of the 32 filters for a handwritten 3" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  MNIST: first the 32 filters, with positive weights in blue and negative ones in orange, then what each of them makes of the same 3, in the same order. Many respond to edges in one direction, with one color on one side of the stroke and the other on the opposite side.
</div>

<div class="row justify-content-center">
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/cifar_filters.png" title="The 32 first-layer filters of the CIFAR-10 network" alt="The 32 first-layer filters of the CIFAR-10 network" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/cifar_first_layer.png" title="Output of the 32 filters for a test photo" alt="Output of the 32 filters for a test photo" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  CIFAR-10: first the 32 filters, whose red, green and blue parts are shown together as a color, then what each of them makes of a photo of a horse. The filters look like noise to the eye, but their outputs pick out the back, the legs and the light body of the horse.
</div>

## Layer by layer

After each convolution, **ReLU** sets every negative value to zero. **Max pooling** then keeps the largest of every 2 × 2 values, which halves the width and height:

$$
\operatorname{ReLU}(z) = \max(0, z)
$$

The next convolution works on these maps instead of the image, so it can combine edges into corners and strokes. The last layer turns everything into ten scores $$z_0, \dots, z_9$$, and **softmax** turns the scores into probabilities:

$$
p_k = \frac{e^{z_k}}{\sum_{j=0}^{9} e^{z_j}}
$$

{% include animation.liquid scene="mnist" label="A handwritten 3 passes through the MNIST network: first-layer maps, pooled maps, second-layer maps, 128 numbers and ten probabilities" %}

<div class="caption">
  A test image on its way through the MNIST network. It is not fully sure: 70.3% for the right answer 3, and 29.4% for 5. Every picture is the real output of that layer. Darker blue is a stronger response in the light theme, brighter blue in the dark one.
</div>

The CIFAR-10 network is deeper, because photos are harder than digits. Its maps shrink from 30 × 30 to 3 × 3, while their number grows from 32 to 512. The early maps still look like the photo. The late ones only say how much of some learned pattern is there. Two **residual blocks** add their input to their output, $$y = F(x) + x$$, which makes a deep network easier to train.

{% include animation.liquid scene="cifar" label="A photo of a horse passes through the CIFAR-10 network, from 32 detailed maps to 512 maps of 3 by 3 and ten probabilities" %}

<div class="caption">
  A test photo on its way through the CIFAR-10 network.
</div>

## How training works

### 1. Measure how wrong the network is

The **loss** looks only at the probability $$p_y$$ that the network gave to the right answer $$y$$:

$$
L = -\ln p_y
$$

A sure and right answer costs almost nothing. An untrained network spreads its guess over ten classes, about 10% each, so its loss is about $$-\ln 0.1 = 2.30$$.

### 2. Find the slope

The **gradient** $$\partial L / \partial w$$ says how the loss changes when one weight $$w$$ goes up a little. For the ten scores it is simply the probability minus the right answer:

$$
\frac{\partial L}{\partial z_k} = p_k - t_k
$$

Here $$t_k$$ is 1 for the right answer and 0 for the other nine. The chain rule carries this back, layer by layer, to every weight. This is **backpropagation**. For a filter weight, it adds up over all positions $$(r, c)$$ of the filter, because the same weight was used at each of them:

$$
\frac{\partial L}{\partial w_{i,j}} = \sum_{r,c} \frac{\partial L}{\partial z_{r,c}} \; x_{r+i-3,\, c+j-3}
$$

### 3. Take a small step downhill

**Gradient descent** moves every weight against its slope. The learning rate $$\eta$$ sets the size of the step:

$$
w \leftarrow w - \eta \, \frac{\partial L}{\partial w}
$$

Here is one real step, on one image of a 5, from random weights and with $$\eta = 0.01$$:

|                                 | Before   | After    |
| ------------------------------- | -------- | -------- |
| Probability of "5"              | 0.100    | 0.109    |
| Loss                            | 2.303    | 2.212    |
| One filter weight, slope 0.0212 | -0.07011 | -0.07032 |

The slope at the score for "5" is $$0.100 - 1 = -0.900$$, so the step raises that score. The other nine slopes are positive, so their scores go down. Each weight moves very little, but all 454,922 move at once.

### 4. Repeat

Training repeats this with 100 new images at a time.

{% include animation.liquid scene="descent" label="The path of a training run on the loss surface, from a random start on high ground to the trained network in the valley, with eight filters changing along the way" legend="orange:Path of the training" %}

<div class="caption">
  A recorded training run of the MNIST network. The background is its real loss, measured on 400 training images. The network has 454,922 weights, and the map shows the two directions in which they moved most, which cover 98% of the movement. Paler ground is lower loss in the light theme, darker ground in the dark one.
</div>

|  Step | Images seen | Test loss | Right on the test set |
| ----: | ----------: | --------: | --------------------: |
|     0 |           0 |      2.30 |                 11.2% |
|    20 |       2,000 |      0.83 |                 77.4% |
|   100 |      10,000 |      0.20 |                 94.2% |
|   600 |      60,000 |     0.047 |                 98.5% |
| 1,800 |     180,000 |     0.030 |                 99.0% |

The first 100 steps do most of the work. The rest is fine-tuning.

<div class="row justify-content-center">
  <div class="col-md-9 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/training_loss.png" title="Loss during the recorded training run" alt="Loss during the recorded training run, falling fast in the first 100 steps" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The loss of the same run on a log scale. Each batch has different images, so the training loss jumps, but the trend is down.
</div>

The original training in 2023 left no step-by-step log. I therefore trained the same MNIST network again from random weights, with the same optimizer, learning rate and batch size, for three passes over the training images, to record this section. All other results and pictures come from the 2023 networks.

Both networks use a refined form of the update. MNIST uses **Adam**, which adapts the step size for each weight. CIFAR-10 uses **momentum**, which keeps part of the previous step:

$$
v \leftarrow 0.9 \, v + \frac{\partial L}{\partial w}, \qquad w \leftarrow w - \eta \, v
$$

## Results

<div class="row justify-content-center">
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/mnist_first16.png" title="Answers for the first 16 MNIST test images" alt="Answers for the first 16 MNIST test images" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/cifar_first16.png" title="Answers for the first 16 CIFAR-10 test images" alt="Answers for the first 16 CIFAR-10 test images" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The first 16 images of each test set, not a selection, with the network's answer and its probability. Right answers are blue, wrong ones orange. The one mistake among these 32 is the first photo, a cat taken for a dog.
</div>

<div class="row justify-content-center">
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/mnist_confusion.png" title="MNIST answers by label" alt="MNIST answers by label" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/cifar_confusion.png" title="CIFAR-10 answers by label" alt="CIFAR-10 answers by label" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  All 10,000 test images of each set: the label on the left, the network's answer below. Digits are confused only a few times. Among the photos, cats are the hardest, with 61.6% right: 167 of 1,000 are taken for dogs. Cars are the easiest, with 93.9%.
</div>

### Where they fail

<div class="row justify-content-center">
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/mnist_errors.png" title="The most confident errors on MNIST" alt="The most confident errors on MNIST" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
  <div class="col-md-6 mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/CNN/cifar_errors.png" title="The most confident errors on CIFAR-10" alt="The most confident errors on CIFAR-10" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The eight wrong answers that each network was most sure of, all close to 100%. Some digits are hard for people too. The third CIFAR-10 picture looks like a car, but its label is airplane.
</div>

## Limitations

- **The test accuracy may be slightly optimistic.** The training script printed it during training, and there was no separate validation set.
- **CIFAR-10 has room to improve.** The training used no random crops or flips, which usually help.
- **A probability is not a guarantee.** The errors above were made with high confidence.

## References

- LeCun, Y., Bottou, L., Bengio, Y., & Haffner, P. (1998). [Gradient-based learning applied to document recognition](https://doi.org/10.1109/5.726791). MNIST.
- Krizhevsky, A. (2009). [Learning multiple layers of features from tiny images](https://www.cs.toronto.edu/~kriz/learning-features-2009-TR.pdf). CIFAR-10.
- He, K., Zhang, X., Ren, S., & Sun, J. (2016). [Deep residual learning for image recognition](https://arxiv.org/abs/1512.03385). Residual blocks.
- Kingma, D. P., & Ba, J. (2015). [Adam: a method for stochastic optimization](https://arxiv.org/abs/1412.6980).
