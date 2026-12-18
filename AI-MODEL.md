# FoodWise AI Food Freshness Reference Architecture

## Dataset Composition (2,27,790+ Reference Photos)
FoodWise's simulated camera freshness classifier references three benchmark computer-vision datasets totaling **2,27,790 images**:

| Dataset | Reference Photos | Purpose in FoodWise |
| :--- | :---: | :--- |
| **Food-101** | 101,000 | Visual food category recognition (Rice, Biryani, Roti, Curry, Bakery, Fruits, Sweets) |
| **Food Freshness Dataset** | 70,000 | Fresh vs stale/spoiled visual texture & discoloration reference |
| **Waste Segregation Dataset** | 56,790 | Organic compostable vs reusable food separation |
| **Total Reference Corpus** | **2,27,790** | Multi-class freshness & zero-waste routing reference |

## In-Browser Scoring vs Future ML Pipeline
- **In-Browser Rules & Reference Engine (`js/donor.js`, `js/camera-check.js`):** Evaluates captured/uploaded food photos alongside donor sensory inputs (`Preparation Time`, `Storage Condition`, `Smell`, `Look`, `Taste`) using deterministic rule-based scoring (`GREEN` Likely Fresh, `YELLOW` Use With Caution, `RED` Not Suitable for Humans).
- **Offline Training Blueprint (`ml-model/train_model.py`):** Provides a MobileNetV2 transfer-learning training script using Keras/TensorFlow for future server/TFLite deployment.
- **Human-in-the-Loop Policy:** AI output is strictly for reference; final food acceptance always requires human verification (Donor sensory confirmation + NGO phone call verification).
