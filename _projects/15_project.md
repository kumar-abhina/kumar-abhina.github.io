---
layout: page
title: AlexNet on CIFAR-10
description: AlexNet built layer by layer in PyTorch and trained from scratch to recognize ten classes with 90.5% accuracy
img: assets/img/thumbs/alexnet.jpg
tags: formatting math
importance: 4
category: work
clip: alexnet
---

<a href="https://github.com/kumar-abhina/AlexNet-CIFAR10">GitHub</a>

## Overview

This project builds AlexNet in PyTorch, layer by layer, and trains it from scratch to recognize the ten classes of CIFAR-10. It classifies **90.5%** of the 10,000 test images correctly.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/alexnet/network.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  Five test images and what the trained network says about them. The size of each block follows the size of its output. One truck is taken for a car.
</div>

The page [Inside a convolutional network]({{ '/projects/12_project/' | relative_url }}) explains convolution, pooling and backpropagation with two smaller networks. This page is about the design and the training of a large one.

## The network

| Layer             | Details                                    | Output        |
| ----------------- | ------------------------------------------ | ------------- |
| Input             | 32 × 32 image enlarged to 227 × 227        | 3 × 227 × 227 |
| Convolution 1     | 96 filters, 11 × 11, stride 4; max pooling | 96 × 27 × 27  |
| Convolution 2     | 256 filters, 5 × 5; max pooling            | 256 × 13 × 13 |
| Convolution 3     | 384 filters, 3 × 3                         | 384 × 13 × 13 |
| Convolution 4     | 384 filters, 3 × 3                         | 384 × 13 × 13 |
| Convolution 5     | 256 filters, 3 × 3; max pooling            | 256 × 6 × 6   |
| Fully connected 1 | dropout 0.5                                | 4096          |
| Fully connected 2 | dropout 0.5                                | 4096          |
| Fully connected 3 | one output per class                       | 10            |

Every layer except the last is followed by ReLU.

### Size of each output

An input of width $$n$$, a filter of width $$k$$, padding $$p$$ and stride $$s$$ give an output of width:

$$
o = \left\lfloor \frac{n - k + 2p}{s} \right\rfloor + 1
$$

The first convolution gives $$(227 - 11)/4 + 1 = 55$$. Max pooling with a 3 × 3 window and stride 2 then gives $$(55 - 3)/2 + 1 = 27$$.

### Number of weights

A convolution with $$c_{in}$$ input maps and $$c_{out}$$ filters has $$(k^2 c_{in} + 1) \, c_{out}$$ weights. A fully connected layer has $$(n_{in} + 1) \, n_{out}$$. The first fully connected layer alone has:

$$
(256 \cdot 6 \cdot 6 + 1) \cdot 4096 = 37{,}752{,}832
$$

The whole network has 58.3 million weights, and about 94% of them are in the three fully connected layers. Dropout is used there for this reason: it switches off half of the inputs at random in every training step, so the network can't rely on single ones.

### Differences from the 2012 paper

Batch normalization replaces local response normalization. It brings every map to mean 0 and variance 1 within a batch, then lets the network choose the scale $$\gamma$$ and shift $$\beta$$:

$$
\hat{z} = \gamma \, \frac{z - \mu_B}{\sqrt{\sigma_B^2 + \epsilon}} + \beta
$$

The convolutions are also not split over two GPUs, as they were in the paper.

## Training

- **Data:** 45,000 images for training, 5,000 for validation and 10,000 for the test. The test images are used only once, at the end.
- **Augmentation:** random crops and horizontal flips, on the training images only.
- **Length:** 30 epochs with batches of 100, about 15 minutes on an RTX 4080 laptop GPU.

The optimizer is stochastic gradient descent with momentum $$\mu = 0.9$$ and weight decay $$\lambda = 0.005$$. For the loss $$L$$, each step is:

$$
\mathbf{v} \leftarrow \mu \mathbf{v} + \nabla L(\mathbf{w}) + \lambda \mathbf{w}, \qquad \mathbf{w} \leftarrow \mathbf{w} - \eta \, \mathbf{v}
$$

The learning rate starts at $$\eta_0 = 0.005$$ and falls to zero along a cosine. In epoch $$t$$ of $$T = 30$$, counted from zero, it is:

$$
\eta_t = \frac{\eta_0}{2} \left( 1 + \cos \frac{\pi t}{T} \right)
$$

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/alexnet/training.png" title="Loss and accuracy per epoch" alt="Training and validation loss fall over 30 epochs; training accuracy ends at 97 percent and validation accuracy near 91" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Loss and accuracy after every epoch.
</div>

In the last epochs the training accuracy reaches 97%, while the validation accuracy levels off near 91%. The network overfits a little. The weights of the best validation epoch are kept.

## Results

|                             | Images | Accuracy | Loss  |
| --------------------------- | ------ | -------- | ----- |
| Validation, best epoch (29) | 5,000  | 90.78%   | 0.282 |
| Test                        | 10,000 | 90.53%   | 0.298 |

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/alexnet/predictions.png" title="Predictions on test images" alt="18 small test photos with the predicted class; two of them are wrong" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Random test images with the predicted class and its probability. Wrong predictions are red.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/alexnet/confusion_matrix.png" title="Confusion matrix" alt="Confusion matrix of the ten classes with values between 81 and 96 percent on the diagonal" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  How the test images of each class were classified, in percent.
</div>

Cars are the easiest class (96%) and cats the hardest (81%). The most common mistake is mixing up cats and dogs.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/alexnet/filters.png" title="Filters of the first layer" alt="96 small color patches; about half show edges or plain colors, the others look like noise" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The 96 filters of the first convolution.
</div>

About half of the filters in the first layer became edge and color detectors. Many others still look like noise.

## References

- A. Krizhevsky, I. Sutskever and G. E. Hinton, [ImageNet Classification with Deep Convolutional Neural Networks](https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html), NeurIPS 2012
- The layout of the model code follows the tutorial [Writing AlexNet from Scratch in PyTorch](https://www.digitalocean.com/community/tutorials/alexnet-pytorch)
