# The format of the content

## Modules

Properties:

1. name ---- the name of the module.
2. introduction ---- the introduction of the module.
3. content ---- the levels of the module.

EXAMPLE 1: 

```json
[
    {
        "name": "M1",
        "introduction": [
            "We'll learn substracting and plusing.",
            "Substracting and adding is one of the most important part of basic math."
        ],
        "content": [
            ...
        ]
    }
]
```

In the introduction of the example, one element corresponds one line.

The specific content of the example, it will show in the next example.

## Levels

Properties:

1. name ---- the name of the level.
2. introduction ---- the introduction of the level.
3. content ---- the content of the level.

EXAMPLE 2
```json
[
    {
        "name": "Basic adding",
        "introduction": [
            "We'll learn basic adding."
        ],
        "content": []
    },
    {
        "name": "Basic substracting",
        "introduction": [
            "We'll learn basic substracting."
        ],
        "content": []
    }
]
```

In the introduction of the example, one element corresponds one line too.

The specific content of the example, it will show in the next example.

## Showing units

### Knowledge

Properties:

1. content ---- the content of the knowledge.
2. type ---- the type of the showing units ---- Knowledge.

EXAMPLE 3

```json
{
    "type": "knowledge",
    "content": []
}
```

### Question

Properites:

1. question ---- the content of the question.
2. answer ---- the answer to the question.
3. type ---- the type of the showing units ---- Question.

EXAMPLE 4

```json
{
    "type": "question",
    "question": "1 + 2 = ()",
    "answer": "3"
}
```