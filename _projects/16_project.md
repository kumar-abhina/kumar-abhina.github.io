---
layout: page
title: Material Segmentation with U-Net
description: A U-Net built in PyTorch that separates a material such as wood, leather or glass from the background of a photo
img: assets/img/thumbs/unet.jpg
tags: formatting math
importance: 4
category: work
clip: unet
---

<a href="https://github.com/kumar-abhina/U-Net-PyTorch">GitHub</a>

## Overview

This project builds a U-Net in PyTorch and trains it to separate a material, such as wood, leather or glass, from the background of a photo. The result is a mask: for every pixel, the network decides whether it belongs to the material.

On 200 test photos, the predicted masks reach a mean IoU of **0.87**. An IoU of 1 is a perfect mask.

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include video.liquid path="assets/Projects/unet/network.mp4" class="img-fluid rounded z-depth-1" controls=true autoplay=true muted=true loop=true %}
  </div>
</div>
<div class="caption">
  Two test photos on their way through the network: a good result (IoU 0.98) and a weaker one (IoU 0.81). The numbers are the channels of each block.
</div>

## The network

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/unet/architecture.png" title="U-Net architecture" alt="Diagram of the U-Net: four encoder blocks going down, a bottom block with 1024 channels, and four decoder blocks going up, joined by skip connections" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  The architecture, with 31 million parameters.
</div>

- **The encoder** shrinks the photo step by step. It learns what is in the photo, but loses the exact position.
- **The decoder** enlarges the result again, back to the size of the photo.
- **The skip connections** pass the fine details of the encoder directly to the decoder. This is why U-Net can draw sharp outlines.

Each block has two 3 × 3 convolutions with batch normalization and ReLU. Max pooling halves the width and height on the way down, and the number of channels doubles. On the way up, a transposed convolution doubles the size. For an input of width $$n$$, a filter of width $$k$$ and stride $$s$$, its output has the width:

$$
o = (n - 1) \, s + k
$$

With $$k = s = 2$$ this is exactly $$2n$$, so the enlarged features $$\mathbf{u}_l$$ fit those of the encoder $$\mathbf{e}_l$$ at the same level. The decoder block $$f_l$$ gets both, joined along the channels:

$$
\mathbf{d}_l = f_l\left( \left[ \mathbf{e}_l, \; \mathbf{u}_l \right] \right)
$$

The last layer gives one value $$z_i$$ per pixel. The sigmoid function turns it into the probability that the pixel belongs to the material:

$$
p_i = \sigma(z_i) = \frac{1}{1 + e^{-z_i}}
$$

Pixels above 0.5 form the mask. The first U-Net (Ronneberger et al., 2015) used no batch normalization and gave a mask smaller than the photo. Here the convolutions are padded, so photo and mask have the same size.

## How we used it

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/unet/pipeline.png" title="Steps of the project" alt="Six steps: data, split, prepare, train, select and test" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  From the photos to the test.
</div>

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/unet/steps.png" title="From photo to mask" alt="Two test photos with the probability of material, the mask, the overlay and the true mask" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  What the network does with a photo. The background is blue in the overlay.
</div>

### The loss

The network learns with the binary cross-entropy over all $$N$$ pixels, with the true mask $$y_i$$ and the predicted probability $$p_i$$:

$$
L = -\frac{1}{N} \sum_{i=1}^{N} \left[ y_i \log p_i + (1 - y_i) \log (1 - p_i) \right]
$$

Its derivative is simple. For each pixel, it is the predicted probability minus the true value:

$$
\frac{\partial L}{\partial z_i} = \frac{1}{N} \left( p_i - y_i \right)
$$

### The scores

Two scores compare the predicted mask $$A$$ with the true mask $$B$$. Both are 1 for a perfect mask:

$$
\text{IoU} = \frac{\lvert A \cap B \rvert}{\lvert A \cup B \rvert}, \qquad \text{Dice} = \frac{2 \, \lvert A \cap B \rvert}{\lvert A \rvert + \lvert B \rvert} = \frac{2 \, \text{IoU}}{1 + \text{IoU}}
$$

The last step holds for a single photo. Pixel accuracy is the share of pixels that are right.

## Training

| Setting            | Value                                                     |
| ------------------ | --------------------------------------------------------- |
| Photos             | 700 training, 100 validation, 200 test                    |
| Photo size         | 256 × 256                                                 |
| Epochs, batch size | 50, 16                                                    |
| Optimizer          | Adam, learning rate 0.001, falling to zero along a cosine |
| Augmentation       | Random horizontal flips                                   |
| Time               | 11 minutes on an RTX 4080 laptop GPU                      |
| Best epoch         | 41, with a validation IoU of 0.883                        |

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/unet/training.png" title="Loss and validation scores" alt="The training and validation loss fall from about 0.5 to 0.26; the validation IoU rises to 0.88 and the Dice score to 0.93" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Loss and validation scores after every epoch.
</div>

## Test results

In most photos the material fills a large part of the picture. Marking the whole photo as material already gives a high score, so the last column shows it for comparison.

| Material | Photos  | IoU       | Dice      | Pixel accuracy | IoU if everything is marked |
| -------- | ------- | --------- | --------- | -------------- | --------------------------- |
| Wood     | 20      | 0.940     | 0.960     | 0.950          | 0.876                       |
| Stone    | 23      | 0.930     | 0.961     | 0.940          | 0.894                       |
| Leather  | 26      | 0.908     | 0.949     | 0.925          | 0.785                       |
| Fabric   | 18      | 0.884     | 0.933     | 0.891          | 0.871                       |
| Plastic  | 22      | 0.867     | 0.922     | 0.885          | 0.807                       |
| Foliage  | 15      | 0.862     | 0.920     | 0.883          | 0.800                       |
| Water    | 16      | 0.862     | 0.910     | 0.897          | 0.795                       |
| Glass    | 17      | 0.820     | 0.890     | 0.846          | 0.727                       |
| Metal    | 23      | 0.809     | 0.888     | 0.838          | 0.754                       |
| Paper    | 20      | 0.802     | 0.875     | 0.832          | 0.761                       |
| **All**  | **200** | **0.870** | **0.922** | **0.890**      | **0.808**                   |

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/unet/test_iou.png" title="IoU per material" alt="Bars of the mean IoU per material for U-Net and for marking the whole photo; U-Net is higher for every material" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Mean IoU per material, with the number of test photos.
</div>

U-Net has a higher mean IoU for every material. The gain is largest for leather (0.12) and smallest for fabric (0.01).

<div class="row justify-content-center">
  <div class="col-sm mt-3 mt-md-0">
    {% include figure.liquid path="assets/Projects/unet/predictions.png" title="Six test photos" alt="Six test photos with the true mask and the predicted mask below each" class="img-fluid rounded z-depth-1" zoomable=true %}
  </div>
</div>
<div class="caption">
  Six random test photos. Clear shapes such as the bracelet work well. The gaps between the knitted dolls are missed.
</div>

## Limitations

- **It does not name the material.** It only separates material from background.
- **It is not better on every photo.** It beats marking the whole photo on 108 of the 200 test photos. When the material fills the picture, there is little to gain.
- **Small gaps get lost,** as with the knitted dolls.

## References

- O. Ronneberger, P. Fischer and T. Brox, [U-Net: Convolutional Networks for Biomedical Image Segmentation](https://arxiv.org/abs/1505.04597), MICCAI 2015
- L. Sharan, R. Rosenholtz and E. H. Adelson, "Material perception: What can you see in a brief glance?", Journal of Vision, 14(9), 2014. This is the source of the photos, the [Flickr Material Database](https://people.csail.mit.edu/celiu/CVPR2010/FMD/). They were collected from Flickr under Creative Commons licenses.
