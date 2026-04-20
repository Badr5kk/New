import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Full catalog for kiosk/POS ─────────────────────────────────────────

  async getFullCatalog(storeId: string) {
    const [categories, combos, store] = await Promise.all([
      this.prisma.category.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        include: {
          products: {
            where: { isActive: true },
            orderBy: { displayOrder: 'asc' },
            include: {
              variants: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
              productModifierGroups: {
                orderBy: { displayOrder: 'asc' },
                include: {
                  modifierGroup: {
                    include: {
                      options: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
                    },
                  },
                },
              },
              taxClass: true,
            },
          },
        },
      }),
      this.prisma.combo.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        include: {
          comboItems: {
            orderBy: { displayOrder: 'asc' },
            include: {
              options: {
                include: { product: { select: { id: true, name: true, nameEs: true, imageUrl: true } } },
              },
            },
          },
        },
      }),
      this.prisma.store.findUnique({
        where: { id: storeId },
        select: { id: true, name: true, currency: true, country: true },
      }),
    ]);

    // Flatten modifier groups into product
    const formattedCategories = categories.map((cat) => ({
      ...cat,
      products: cat.products.map((prod) => ({
        id: prod.id,
        name: prod.name,
        nameEs: prod.nameEs,
        nameFr: prod.nameFr,
        nameEn: prod.nameEn,
        slug: prod.slug,
        description: prod.description,
        basePrice: prod.basePrice,
        imageUrl: prod.imageUrl,
        kitchenStation: prod.kitchenStation,
        allergens: prod.allergens,
        calories: prod.calories,
        taxRate: prod.taxClass.rate,
        variants: prod.variants,
        modifierGroups: prod.productModifierGroups.map((pmg) => ({
          id: pmg.modifierGroup.id,
          name: pmg.modifierGroup.name,
          nameEs: pmg.modifierGroup.nameEs,
          selectionType: pmg.modifierGroup.selectionType,
          minSelections: pmg.modifierGroup.minSelections,
          maxSelections: pmg.modifierGroup.maxSelections,
          isRequired: pmg.isRequired ?? pmg.modifierGroup.isRequired,
          displayOrder: pmg.displayOrder,
          options: pmg.modifierGroup.options,
        })),
      })),
    }));

    return {
      storeId,
      store,
      currency: store?.currency ?? 'EUR',
      defaultTaxRate: 0.10,
      categories: formattedCategories,
      combos,
    };
  }

  // ─── Categories CRUD ─────────────────────────────────────────────────────

  async getCategories() {
    return this.prisma.category.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  }

  async createCategory(dto: CreateCategoryDto) {
    return this.prisma.category.create({ data: dto });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    await this.findCategoryOrThrow(id);
    return this.prisma.category.update({ where: { id }, data: dto });
  }

  async deleteCategory(id: string) {
    await this.findCategoryOrThrow(id);
    return this.prisma.category.delete({ where: { id } });
  }

  // ─── Products CRUD ───────────────────────────────────────────────────────

  async getProducts(categoryId?: string) {
    return this.prisma.product.findMany({
      where: categoryId ? { categoryId } : {},
      orderBy: [{ categoryId: 'asc' }, { displayOrder: 'asc' }],
      include: {
        category: { select: { id: true, name: true } },
        taxClass: { select: { id: true, name: true, rate: true } },
        variants: true,
        productModifierGroups: {
          include: { modifierGroup: { include: { options: true } } },
        },
      },
    });
  }

  async getProduct(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        taxClass: true,
        variants: { orderBy: { displayOrder: 'asc' } },
        productModifierGroups: {
          include: { modifierGroup: { include: { options: true } } },
        },
      },
    });
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return product;
  }

  async createProduct(dto: CreateProductDto) {
    const { modifierGroupIds, ...productData } = dto;
    return this.prisma.product.create({
      data: {
        ...productData,
        ...(modifierGroupIds?.length && {
          productModifierGroups: {
            create: modifierGroupIds.map((mgId, i) => ({
              modifierGroupId: mgId,
              displayOrder: i,
            })),
          },
        }),
      },
      include: { variants: true, productModifierGroups: { include: { modifierGroup: true } } },
    });
  }

  async updateProduct(id: string, dto: UpdateProductDto) {
    await this.findProductOrThrow(id);
    const { modifierGroupIds, ...productData } = dto;
    return this.prisma.product.update({
      where: { id },
      data: productData,
      include: { variants: true },
    });
  }

  async deleteProduct(id: string) {
    await this.findProductOrThrow(id);
    return this.prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
  }

  // ─── Private helpers ─────────────────────────────────────────────────────

  private async findCategoryOrThrow(id: string) {
    const cat = await this.prisma.category.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException(`Category ${id} not found`);
    return cat;
  }

  private async findProductOrThrow(id: string) {
    const prod = await this.prisma.product.findUnique({ where: { id } });
    if (!prod) throw new NotFoundException(`Product ${id} not found`);
    return prod;
  }
}
