# Built-in draw.io shapes and stencil catalog

Prefer Draw.io Desktop's built-in vector stencils (`shape=mxgraph.*` or native
primitives) over embedding base64 PNG icons. Built-in shapes scale cleanly at
any export scale, keep `.drawio` diffs small, and avoid third-party icon
licensing issues.

Pass any stencil through `box(..., extra="shape=...;")` or `card(...)`. Always
keep `shadow=0;html=1;whiteSpace=wrap;` and verify text placement visually
because icon stencils place labels below the shape (`verticalLabelPosition=bottom;verticalAlign=top;`).

## Core and architecture primitives

| Element | Style fragment | Notes |
| --- | --- | --- |
| Rounded box | `rounded=1;arcSize=8;absoluteArcSize=1;` | Default in `box()` |
| Database / store | `shape=cylinder3;boundedLbl=1;size=9;` | Built into `box(..., shape="cylinder")` |
| Document | `shape=document;whiteSpace=wrap;boundedLbl=1;size=0.22;` | Reports, specs, artifacts |
| Queue / buffer | `shape=mxgraph.flowchart.direct_data;` | Horizontal cylinder for queues |
| Cloud / internet | `ellipse;shape=cloud;` | External network boundary |
| Hexagon / service | `shape=hexagon;perimeter=hexagonPerimeter2;fixedSize=1;size=14;` | Microservices, gateways |
| Decision | `rhombus;whiteSpace=wrap;` | Flowcharts and activity diagrams |
| Actor (stick figure) | `shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;` | Lightweight human actor |
| Note / callout | `shape=note;whiteSpace=wrap;backgroundOutline=1;size=14;` | Folded-corner note |

## C4 model shapes

`scripts/notations/c4.py` (`C4Diagram`) builds readable C4 boxes with
preset-matched colors. When matching official C4 stencils is needed, Draw.io
also bundles:

| C4 element | Style fragment |
| --- | --- |
| Person | `shape=mxgraph.c4.person2;align=center;whiteSpace=wrap;html=1;` |
| Software System / Container | `rounded=1;arcSize=8;absoluteArcSize=1;whiteSpace=wrap;html=1;` |
| Database Container | `shape=cylinder3;boundedLbl=1;size=9;whiteSpace=wrap;html=1;` |
| Web Browser Container | `shape=mxgraph.c4.webBrowserContainer2;whiteSpace=wrap;html=1;` |
| System / Container Boundary | `rounded=1;dashed=1;dashPattern=4 4;container=1;whiteSpace=wrap;html=1;` |

## ER / Crow's Foot edge markers

Use with `startFill=0;endFill=0;startSize=10;endSize=10;` (handled
automatically by `ERDiagram.relation()` in `scripts/notations/er.py`):

| Meaning | Shorthand | Native draw.io arrow |
| --- | --- | --- |
| Mandatory one (`1`) | `"1"` | `ERmandOne` |
| One (plain bar) | `"ERone"` | `ERone` |
| Zero or one (`0..1`) | `"0..1"` | `ERzeroToOne` |
| One or many (`1..*`) | `"1..*"` | `ERoneToMany` |
| Zero or many (`0..*`) | `"0..*"` | `ERzeroToMany` |
| Many (`*`) | `"*"` | `ERmany` |

## AWS Architecture Icons (AWS4)

Combine with `sketch=0;outlineConnect=0;fontColor=#232F3E;strokeColor=none;verticalLabelPosition=bottom;verticalAlign=top;align=center;aspect=fixed;` and set `fillColor` to the service category color:

| Service | `resIcon` or `shape` |
| --- | --- |
| API Gateway | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.api_gateway;` |
| Lambda | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.lambda;` |
| ECS | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.ecs;` |
| EKS | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.eks;` |
| S3 | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.s3;` |
| RDS | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.rds;` |
| DynamoDB | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.dynamodb;` |
| SQS | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.sqs;` |
| SNS | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.sns;` |
| EventBridge | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.eventbridge;` |
| CloudFront | `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.cloudfront;` |
| VPC / Subnet group | `shape=mxgraph.aws4.group;grIcon=mxgraph.aws4.group_vpc2;strokeColor=#8C4FFF;fillColor=none;verticalAlign=top;align=left;spacingLeft=30;` |

## Kubernetes stencils

Combine with `aspect=fixed;html=1;align=center;verticalLabelPosition=bottom;verticalAlign=top;fillColor=#326CE5;strokeColor=#FFFFFF;`:

| Resource | `shape` |
| --- | --- |
| Ingress | `shape=mxgraph.kubernetes.icon2;prIcon=ing;` |
| Service | `shape=mxgraph.kubernetes.icon2;prIcon=svc;` |
| Deployment | `shape=mxgraph.kubernetes.icon2;prIcon=deploy;` |
| Pod | `shape=mxgraph.kubernetes.icon2;prIcon=pod;` |
| StatefulSet | `shape=mxgraph.kubernetes.icon2;prIcon=sts;` |
| PersistentVolume | `shape=mxgraph.kubernetes.icon2;prIcon=pv;` |
| ConfigMap | `shape=mxgraph.kubernetes.icon2;prIcon=cm;` |
| Secret | `shape=mxgraph.kubernetes.icon2;prIcon=secret;` |
| CronJob | `shape=mxgraph.kubernetes.icon2;prIcon=cronjob;` |
| Namespace group | `shape=mxgraph.kubernetes.icon2;prIcon=ns;` |

## Visual-only BPMN shapes (not executable BPMN 2.0)

Use only when the user wants a visual process illustration in `.drawio`. Do not
use `.drawio` XML as an executable BPMN 2.0 model for Camunda or Zeebe engines.

| Element | Style fragment |
| --- | --- |
| Start event | `shape=mxgraph.bpmn.shape;perimeter=ellipsePerimeter;symbol=general;outline=standard;` |
| End event | `shape=mxgraph.bpmn.shape;perimeter=ellipsePerimeter;symbol=general;outline=end;` |
| Exclusive gateway (XOR) | `shape=mxgraph.bpmn.shape;perimeter=rhombusPerimeter;symbol=exclusiveGw;outline=none;` |
| Parallel gateway (AND) | `shape=mxgraph.bpmn.shape;perimeter=rhombusPerimeter;symbol=parallelGw;outline=none;` |
| Task | `rounded=1;arcSize=10;absoluteArcSize=1;whiteSpace=wrap;html=1;` |
| Swimlane pool | `swimlane;horizontal=0;startSize=28;whiteSpace=wrap;html=1;` |
